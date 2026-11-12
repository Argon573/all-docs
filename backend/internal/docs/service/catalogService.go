package service

import (
	"context"
	"credits/ent"
	"credits/internal/docs/dto"
	"credits/internal/docs/repository"
	"fmt"
	"os"
	"path/filepath"
	"time"
)

type CatalogService interface {
	GetDocsFromCategory(ctx context.Context, tag string, page, pageSize int) ([]dto.DocumentPublic, int, error)
	GetCategories(ctx context.Context) ([]dto.CategoryPublic, error)
	GetFilePath(ctx context.Context, route, format, sessionKey string) (path, downloadName, contentType, resolvedFormat string, docID int, err error)
	Search(ctx context.Context, request string) ([]dto.DocumentPublic, error)
	GetCategoryFromTag(ctx context.Context, tag string) (dto.CategoryPublic, error)
	GetDocFromID(ctx context.Context, id int, recordView bool) (dto.DocumentPublic, error)
	GetDocByRoute(ctx context.Context, route string, recordView bool) (dto.DocumentPublic, int, error)
	Sitemap(ctx context.Context) (docs []dto.DocumentPublic, cats []dto.CategoryPublic, err error)
}

type catalogService struct {
	repo repository.CatalogRepository
}

func NewCatalogService(repo repository.CatalogRepository) CatalogService {
	return &catalogService{repo: repo}
}

func (s *catalogService) GetDocsFromCategory(ctx context.Context, tag string, page, pageSize int) ([]dto.DocumentPublic, int, error) {
	docs, total, err := s.repo.GetDocsFromCategory(ctx, tag, page, pageSize, true)
	if err != nil {
		return nil, 0, err
	}
	out := make([]dto.DocumentPublic, 0, len(docs))
	for _, d := range docs {
		out = append(out, dto.FromDocument(d, false))
	}
	return out, total, nil
}

func (s *catalogService) GetCategories(ctx context.Context) ([]dto.CategoryPublic, error) {
	categories, err := s.repo.GetCategories(ctx, true)
	if err != nil {
		return nil, err
	}
	out := make([]dto.CategoryPublic, 0, len(categories))
	for _, c := range categories {
		n, _ := s.repo.CountDocsInCategory(ctx, c.ID, true)
		out = append(out, dto.FromCategory(c, n))
	}
	return out, nil
}

func (s *catalogService) GetFilePath(ctx context.Context, route, format, sessionKey string) (string, string, string, string, int, error) {
	res, err := s.repo.ResolveDownload(ctx, route, format)
	if err != nil {
		return "", "", "", "", 0, err
	}
	fullPath := filepath.Join("./uploads", res.CategoryRoute, res.FileName)
	clean := filepath.Clean(fullPath)
	rel, err := filepath.Rel("./uploads", clean)
	if err != nil || len(rel) >= 2 && rel[:2] == ".." {
		return "", "", "", "", 0, fmt.Errorf("некорректный путь файла")
	}
	if _, err := os.Stat(clean); err != nil {
		return "", "", "", "", 0, fmt.Errorf("файл не найден")
	}

	resolved := res.ResolvedFormat
	if resolved == "doc" {
		resolved = "docx"
	}
	_, _ = s.repo.RecordDownload(ctx, res.Document.ID, resolved, sessionKey, 15*time.Minute)

	ct := "application/octet-stream"
	switch res.ResolvedFormat {
	case "pdf":
		ct = "application/pdf"
	case "docx":
		ct = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
	case "doc":
		ct = "application/msword"
	}
	return clean, filepath.Base(res.FileName), ct, res.ResolvedFormat, res.Document.ID, nil
}

func (s *catalogService) Search(ctx context.Context, request string) ([]dto.DocumentPublic, error) {
	docs, err := s.repo.Search(ctx, request, true)
	if err != nil {
		return nil, err
	}
	_ = s.repo.RecordSearch(ctx, request, len(docs))
	out := make([]dto.DocumentPublic, 0, len(docs))
	for _, d := range docs {
		out = append(out, dto.FromDocument(d, false))
	}
	return out, nil
}

func (s *catalogService) GetCategoryFromTag(ctx context.Context, tag string) (dto.CategoryPublic, error) {
	c, err := s.repo.GetCategoryFromTag(ctx, tag)
	if err != nil {
		return dto.CategoryPublic{}, err
	}
	if !c.Published {
		return dto.CategoryPublic{}, fmt.Errorf("категория не найдена")
	}
	n, _ := s.repo.CountDocsInCategory(ctx, c.ID, true)
	return dto.FromCategory(c, n), nil
}

func (s *catalogService) enrichRelated(ctx context.Context, d *ent.Documents) dto.DocumentPublic {
	out := dto.FromDocument(d, false)
	var related []*ent.Documents
	if len(d.RelatedIDs) > 0 {
		related, _ = s.repo.GetDocsByIDs(ctx, d.RelatedIDs, true)
	}
	if len(related) == 0 {
		related, _ = s.repo.GetRelatedFallback(ctx, d.CategoryTag, d.ID, 6)
	}
	for _, r := range related {
		if r.ID == d.ID {
			continue
		}
		out.Related = append(out.Related, dto.DocLink{
			ID:       r.ID,
			Document: r.Document,
			Route:    r.Route,
			Slug:     dto.SlugFromRoute(r.Route),
		})
	}
	return out
}

func (s *catalogService) GetDocFromID(ctx context.Context, id int, recordView bool) (dto.DocumentPublic, error) {
	d, err := s.repo.GetDocFromID(ctx, id, true)
	if err != nil {
		return dto.DocumentPublic{}, err
	}
	if recordView {
		_ = s.repo.RecordView(ctx, d.ID)
	}
	return s.enrichRelated(ctx, d), nil
}

func (s *catalogService) GetDocByRoute(ctx context.Context, route string, recordView bool) (dto.DocumentPublic, int, error) {
	d, err := s.repo.GetDocByRoute(ctx, route, true)
	if err != nil {
		// 301?
		redir, rerr := s.repo.GetRedirect(ctx, route)
		if rerr == nil && redir.Edges.Document != nil {
			return dto.DocumentPublic{}, redir.Edges.Document.ID, fmt.Errorf("redirect:%d", redir.DocumentID)
		}
		return dto.DocumentPublic{}, 0, err
	}
	if recordView {
		_ = s.repo.RecordView(ctx, d.ID)
	}
	return s.enrichRelated(ctx, d), d.ID, nil
}

func (s *catalogService) Sitemap(ctx context.Context) ([]dto.DocumentPublic, []dto.CategoryPublic, error) {
	docs, cats, err := s.repo.ListPublishedForSitemap(ctx)
	if err != nil {
		return nil, nil, err
	}
	dout := make([]dto.DocumentPublic, 0, len(docs))
	for _, d := range docs {
		dout = append(dout, dto.FromDocument(d, false))
	}
	cout := make([]dto.CategoryPublic, 0, len(cats))
	for _, c := range cats {
		cout = append(cout, dto.FromCategory(c, 0))
	}
	return dout, cout, nil
}
