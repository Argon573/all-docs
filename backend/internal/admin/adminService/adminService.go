package adminService

import (
	"context"
	"credits/ent"
	"credits/internal/admin/adminRepository"
	"credits/internal/docs/dto"
	"credits/internal/docs/repository"
	"credits/pkg/auth"
	"credits/pkg/files"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

var validTagRegex = regexp.MustCompile(`^[a-zA-Z0-9_-]+$`)
var validRouteRegex = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9._-]*$`)

type AdminService interface {
	Auth(ctx context.Context, login, password string) (string, error)
	CheckToken(ctx context.Context, token string) (bool, error)
	AddNewCategory(ctx context.Context, category, tag, route, description string, sortOrder int) (*ent.Category, error)
	UpdateCategory(ctx context.Context, id, category, route, description string, published *bool, sortOrder *int) (*ent.Category, error)
	DeleteCategory(ctx context.Context, id string) error
	GetQuantityStats(ctx context.Context) (int, int, error)
	GetAnalytics(ctx context.Context, period string) (map[string]any, error)
	GetAllCategories(ctx context.Context) ([]dto.CategoryPublic, error)
	GetAllDocuments(ctx context.Context, q string, page, pageSize int, published *bool) ([]dto.DocumentPublic, int, error)
	GetDocument(ctx context.Context, id int) (dto.DocumentPublic, error)
	UploadFile(ctx context.Context, meta UploadMeta, fileName string, file io.Reader) (*ent.Documents, []*ent.Alias, error)
	UpdateDocument(ctx context.Context, id int, meta UploadMeta, replaceFile io.Reader, replaceName string, clearFormat string) (dto.DocumentPublic, error)
	DeleteDocument(ctx context.Context, id int) error
	ListAliases(ctx context.Context, docID int) ([]*ent.Alias, error)
	AddAlias(ctx context.Context, docID int, value string) (*ent.Alias, error)
	DeleteAlias(ctx context.Context, aliasID int) error
}

type UploadMeta struct {
	CategoryTag      string
	Document         string
	Route            string
	About            string
	ShortDescription string
	Instruction      string
	Tip              string
	SeoTitle         string
	MetaDescription  string
	H1               string
	Published        *bool
	Aliases          []string
	RelatedIDs       []int
}

type adminService struct {
	repo adminRepository.AdminRepository
	auth auth.JWT
	docs repository.CatalogRepository
}

func NewAdminService(r adminRepository.AdminRepository, a auth.JWT, d repository.CatalogRepository) AdminService {
	return &adminService{repo: r, auth: a, docs: d}
}

func (r *adminService) Auth(ctx context.Context, login, password string) (string, error) {
	admin, err := r.repo.GetAdminFromLogin(ctx, login)
	if err != nil {
		return "", errors.New("неверный логин или пароль")
	}
	if !r.auth.CheckPasswordHash(password, admin.Password) {
		return "", errors.New("неверный логин или пароль")
	}
	jwt, err := r.auth.GenerateJWT(admin.ID, login)
	if err != nil {
		return "", errors.New("неверный логин или пароль")
	}
	return jwt, nil
}

func (r *adminService) CheckToken(ctx context.Context, token string) (bool, error) {
	_, err := r.auth.ValidateToken(token)
	if err != nil {
		return false, err
	}
	return true, nil
}

func (r *adminService) AddNewCategory(ctx context.Context, category, tag, route, description string, sortOrder int) (*ent.Category, error) {
	if !validTagRegex.MatchString(tag) {
		return nil, errors.New("недопустимый тег: разрешены только латинские буквы, цифры, - и _")
	}
	if strings.TrimSpace(category) == "" {
		return nil, errors.New("название категории обязательно")
	}
	if route == "" {
		route = tag
	}
	uploadDir := filepath.Join(".", "uploads", route)
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		return nil, fmt.Errorf("ошибка создания директории категории")
	}
	res, err := r.repo.AddNewCategory(ctx, category, tag, route, description, sortOrder)
	if err != nil {
		_ = os.Remove(uploadDir)
		return nil, err
	}
	return res, nil
}

func (r *adminService) UpdateCategory(ctx context.Context, id, category, route, description string, published *bool, sortOrder *int) (*ent.Category, error) {
	return r.repo.UpdateCategory(ctx, id, category, route, description, published, sortOrder)
}

func (r *adminService) DeleteCategory(ctx context.Context, id string) error {
	cat, err := r.docs.GetCategoryFromTag(ctx, id)
	if err != nil {
		return errors.New("категория не найдена")
	}
	has, err := r.repo.CategoryHasDocuments(ctx, id)
	if err != nil {
		return err
	}
	if has {
		return errors.New("нельзя удалить категорию с привязанными документами: сначала переназначьте или удалите документы")
	}
	if err := r.repo.DeleteCategory(ctx, id); err != nil {
		return err
	}
	// Удаляем пустую директорию, если есть.
	if cat.Route != "" {
		dir := filepath.Join(".", "uploads", filepath.Clean(cat.Route))
		rel, err := filepath.Rel("./uploads", dir)
		if err == nil && !strings.HasPrefix(rel, "..") {
			_ = os.Remove(dir) // только если пустая
		}
	}
	return nil
}

func (r *adminService) GetQuantityStats(ctx context.Context) (int, int, error) {
	return r.repo.GetQuantityStats(ctx)
}

func (r *adminService) GetAnalytics(ctx context.Context, period string) (map[string]any, error) {
	return r.repo.Analytics(ctx, period)
}

func (r *adminService) GetAllCategories(ctx context.Context) ([]dto.CategoryPublic, error) {
	cats, err := r.docs.GetCategories(ctx, false)
	if err != nil {
		return nil, err
	}
	out := make([]dto.CategoryPublic, 0, len(cats))
	for _, c := range cats {
		n, _ := r.docs.CountDocsInCategory(ctx, c.ID, false)
		out = append(out, dto.FromCategory(c, n))
	}
	return out, nil
}

func (r *adminService) GetAllDocuments(ctx context.Context, q string, page, pageSize int, published *bool) ([]dto.DocumentPublic, int, error) {
	docs, total, err := r.repo.GetAllDocuments(ctx, q, page, pageSize, published)
	if err != nil {
		return nil, 0, err
	}
	out := make([]dto.DocumentPublic, 0, len(docs))
	for _, d := range docs {
		out = append(out, dto.FromDocument(d, true))
	}
	return out, total, nil
}

func (r *adminService) GetDocument(ctx context.Context, id int) (dto.DocumentPublic, error) {
	d, err := r.repo.GetDocumentAdmin(ctx, id)
	if err != nil {
		return dto.DocumentPublic{}, errors.New("документ не найден")
	}
	return dto.FromDocument(d, true), nil
}

func sanitizeRoute(route, fallbackTitle string) (string, error) {
	route = strings.TrimSpace(route)
	if route == "" {
		route = slugify(fallbackTitle)
	}
	route = strings.Trim(route, ".")
	if !validRouteRegex.MatchString(route) {
		return "", errors.New("недопустимый route/slug")
	}
	return route, nil
}

func slugify(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	var b strings.Builder
	prevDash := false
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			prevDash = false
			continue
		}
		if !prevDash {
			b.WriteByte('-')
			prevDash = true
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		out = "document"
	}
	return out
}

func (r *adminService) categoryUploadDir(ctx context.Context, tag string) (string, error) {
	cat, err := r.docs.GetCategoryFromTag(ctx, tag)
	if err != nil {
		return "", errors.New("категория не найдена")
	}
	dir := filepath.Join(".", "uploads", cat.Route)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return "", errors.New("не удалось подготовить каталог загрузок")
	}
	return dir, nil
}

func (r *adminService) UploadFile(ctx context.Context, meta UploadMeta, fileName string, file io.Reader) (*ent.Documents, []*ent.Alias, error) {
	if strings.TrimSpace(meta.Document) == "" {
		return nil, nil, errors.New("название документа обязательно")
	}
	if strings.TrimSpace(meta.CategoryTag) == "" {
		return nil, nil, errors.New("категория обязательна")
	}
	route, err := sanitizeRoute(meta.Route, meta.Document)
	if err != nil {
		return nil, nil, err
	}

	format, data, err := files.DetectFormat(fileName, file)
	if err != nil {
		return nil, nil, err
	}
	stored := files.SafeStoredName(format)
	dir, err := r.categoryUploadDir(ctx, meta.CategoryTag)
	if err != nil {
		return nil, nil, err
	}
	physical := filepath.Join(dir, stored)
	if err := os.WriteFile(physical, data, 0644); err != nil {
		return nil, nil, errors.New("не удалось сохранить файл")
	}

	published := true
	if meta.Published != nil {
		published = *meta.Published
	}

	in := adminRepository.CreateDocumentInput{
		CategoryTag:      meta.CategoryTag,
		Document:         meta.Document,
		Route:            route,
		About:            meta.About,
		ShortDescription: meta.ShortDescription,
		Instruction:      meta.Instruction,
		Tip:              meta.Tip,
		SeoTitle:         meta.SeoTitle,
		MetaDescription:  meta.MetaDescription,
		H1:               meta.H1,
		Published:        published,
		Aliases:          meta.Aliases,
		RelatedIDs:       meta.RelatedIDs,
	}
	if files.IsDocLike(format) {
		in.FileDocx = stored
	} else {
		in.FilePdf = stored
	}

	doc, aliases, err := r.repo.UploadFile(ctx, in)
	if err != nil {
		_ = os.Remove(physical)
		return nil, nil, err
	}
	return doc, aliases, nil
}

func (r *adminService) UpdateDocument(ctx context.Context, id int, meta UploadMeta, replaceFile io.Reader, replaceName string, clearFormat string) (dto.DocumentPublic, error) {
	existing, err := r.repo.GetDocumentAdmin(ctx, id)
	if err != nil {
		return dto.DocumentPublic{}, errors.New("документ не найден")
	}

	in := adminRepository.UpdateDocumentInput{}
	if meta.Document != "" {
		in.Document = &meta.Document
	}
	if meta.CategoryTag != "" {
		in.CategoryTag = &meta.CategoryTag
	}
	if meta.About != "" || meta.About == "" {
		// allow clearing via pointer only when provided — about always passed from form
		about := meta.About
		in.About = &about
	}
	sd := meta.ShortDescription
	in.ShortDescription = &sd
	ins := meta.Instruction
	in.Instruction = &ins
	tip := meta.Tip
	in.Tip = &tip
	st := meta.SeoTitle
	in.SeoTitle = &st
	md := meta.MetaDescription
	in.MetaDescription = &md
	h1 := meta.H1
	in.H1 = &h1
	if meta.Published != nil {
		in.Published = meta.Published
	}
	if meta.Aliases != nil {
		in.Aliases = &meta.Aliases
	}
	if meta.RelatedIDs != nil {
		in.RelatedIDs = &meta.RelatedIDs
	}

	if meta.Route != "" && meta.Route != existing.Route {
		route, err := sanitizeRoute(meta.Route, meta.Document)
		if err != nil {
			return dto.DocumentPublic{}, err
		}
		_ = r.repo.SaveSlugRedirect(ctx, existing.Route, id)
		oldSlug := dto.SlugFromRoute(existing.Route)
		_ = r.repo.SaveSlugRedirect(ctx, oldSlug, id)
		in.Route = &route
	}

	var oldFileToRemove string
	catTag := existing.CategoryTag
	if meta.CategoryTag != "" {
		catTag = meta.CategoryTag
	}

	if replaceFile != nil && replaceName != "" {
		format, data, err := files.DetectFormat(replaceName, replaceFile)
		if err != nil {
			return dto.DocumentPublic{}, err
		}
		stored := files.SafeStoredName(format)
		dir, err := r.categoryUploadDir(ctx, catTag)
		if err != nil {
			return dto.DocumentPublic{}, err
		}
		physical := filepath.Join(dir, stored)
		if err := os.WriteFile(physical, data, 0644); err != nil {
			return dto.DocumentPublic{}, errors.New("не удалось сохранить файл")
		}
		if files.IsDocLike(format) {
			if existing.FileDocx != nil {
				oldFileToRemove = *existing.FileDocx
			} else if !strings.EqualFold(filepath.Ext(existing.Route), ".pdf") {
				oldFileToRemove = existing.Route
			}
			in.FileDocx = &stored
		} else {
			if existing.FilePdf != nil {
				oldFileToRemove = *existing.FilePdf
			} else if strings.EqualFold(filepath.Ext(existing.Route), ".pdf") {
				oldFileToRemove = existing.Route
			}
			in.FilePdf = &stored
		}
	}

	switch strings.ToLower(clearFormat) {
	case "docx", "doc":
		in.ClearFileDocx = true
		if existing.FileDocx != nil {
			oldFileToRemove = *existing.FileDocx
		}
	case "pdf":
		in.ClearFilePdf = true
		if existing.FilePdf != nil {
			oldFileToRemove = *existing.FilePdf
		}
	}

	doc, err := r.repo.UpdateDocument(ctx, id, in)
	if err != nil {
		return dto.DocumentPublic{}, err
	}

	if oldFileToRemove != "" {
		dir, err := r.categoryUploadDir(ctx, existing.CategoryTag)
		if err == nil {
			p := filepath.Join(dir, filepath.Base(oldFileToRemove))
			_ = os.Remove(p)
		}
	}

	return dto.FromDocument(doc, true), nil
}

func (r *adminService) DeleteDocument(ctx context.Context, id int) error {
	doc, err := r.repo.DeleteDocument(ctx, id)
	if err != nil {
		return err
	}
	cat, err := r.docs.GetCategoryFromTag(ctx, doc.CategoryTag)
	if err != nil {
		return nil
	}
	dir := filepath.Join(".", "uploads", cat.Route)
	remove := func(name string) {
		if name == "" {
			return
		}
		_ = os.Remove(filepath.Join(dir, filepath.Base(name)))
	}
	if doc.FileDocx != nil {
		remove(*doc.FileDocx)
	}
	if doc.FilePdf != nil {
		remove(*doc.FilePdf)
	}
	// legacy
	remove(doc.Route)
	return nil
}

func (r *adminService) ListAliases(ctx context.Context, docID int) ([]*ent.Alias, error) {
	return r.repo.ListAliases(ctx, docID)
}

func (r *adminService) AddAlias(ctx context.Context, docID int, value string) (*ent.Alias, error) {
	value = strings.TrimSpace(value)
	if value == "" {
		return nil, errors.New("алиас не может быть пустым")
	}
	return r.repo.AddAlias(ctx, docID, value)
}

func (r *adminService) DeleteAlias(ctx context.Context, aliasID int) error {
	return r.repo.DeleteAlias(ctx, aliasID)
}
