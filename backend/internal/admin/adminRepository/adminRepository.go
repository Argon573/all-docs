package adminRepository

import (
	"context"
	"credits/ent"
	"credits/ent/admin"
	"credits/ent/alias"
	"credits/ent/documents"
	"credits/ent/downloadevent"
	"credits/ent/predicate"
	"credits/ent/searchquery"
	"credits/ent/slugredirect"
	"credits/internal/docs/repository"
	"errors"
	"fmt"
	"strings"
	"time"
)

type AdminRepository interface {
	GetAdminFromLogin(ctx context.Context, login string) (*ent.Admin, error)
	AddNewCategory(ctx context.Context, categoryName, tag, route, description string, sortOrder int) (*ent.Category, error)
	UpdateCategory(ctx context.Context, id, categoryName, route, description string, published *bool, sortOrder *int) (*ent.Category, error)
	DeleteCategory(ctx context.Context, id string) error
	CategoryHasDocuments(ctx context.Context, id string) (bool, error)
	UploadFile(ctx context.Context, in CreateDocumentInput) (*ent.Documents, []*ent.Alias, error)
	UpdateDocument(ctx context.Context, id int, in UpdateDocumentInput) (*ent.Documents, error)
	DeleteDocument(ctx context.Context, id int) (*ent.Documents, error)
	GetDocumentAdmin(ctx context.Context, id int) (*ent.Documents, error)
	GetAllDocuments(ctx context.Context, q string, page, pageSize int, published *bool) ([]*ent.Documents, int, error)
	GetQuantityStats(ctx context.Context) (int, int, error)
	ReplaceAliases(ctx context.Context, docID int, aliases []string) ([]*ent.Alias, error)
	ListAliases(ctx context.Context, docID int) ([]*ent.Alias, error)
	DeleteAlias(ctx context.Context, aliasID int) error
	AddAlias(ctx context.Context, docID int, value string) (*ent.Alias, error)
	SaveSlugRedirect(ctx context.Context, oldSlug string, docID int) error
	Analytics(ctx context.Context, period string) (map[string]any, error)
}

type CreateDocumentInput struct {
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
	FileDocx         string
	FilePdf          string
	Published        bool
	Aliases          []string
	RelatedIDs       []int
}

type UpdateDocumentInput struct {
	Document         *string
	Route            *string
	CategoryTag      *string
	About            *string
	ShortDescription *string
	Instruction      *string
	Tip              *string
	SeoTitle         *string
	MetaDescription  *string
	H1               *string
	FileDocx         *string
	FilePdf          *string
	ClearFileDocx    bool
	ClearFilePdf     bool
	Published        *bool
	Aliases          *[]string
	RelatedIDs       *[]int
}

type adminRepository struct {
	client *ent.Client
}

func NewAdminRepository(client *ent.Client) AdminRepository {
	return &adminRepository{client: client}
}

func (c *adminRepository) GetAdminFromLogin(ctx context.Context, login string) (*ent.Admin, error) {
	return c.client.Admin.Query().Where(admin.LoginEQ(login)).Only(ctx)
}

func (c *adminRepository) AddNewCategory(ctx context.Context, categoryName, tag, route, description string, sortOrder int) (*ent.Category, error) {
	if route == "" {
		route = tag
	}
	builder := c.client.Category.Create().
		SetID(tag).
		SetCategory(categoryName).
		SetRoute(route).
		SetSortOrder(sortOrder).
		SetPublished(true)
	if description != "" {
		builder.SetDescription(description)
	}
	newCategory, err := builder.Save(ctx)
	if err != nil {
		if ent.IsConstraintError(err) {
			return nil, errors.New("категория с таким тегом или названием уже существует")
		}
		return nil, err
	}
	return newCategory, nil
}

func (c *adminRepository) UpdateCategory(ctx context.Context, id, categoryName, route, description string, published *bool, sortOrder *int) (*ent.Category, error) {
	upd := c.client.Category.UpdateOneID(id)
	if categoryName != "" {
		upd.SetCategory(categoryName)
	}
	if route != "" {
		upd.SetRoute(route)
	}
	if description != "" {
		upd.SetDescription(description)
	}
	if published != nil {
		upd.SetPublished(*published)
	}
	if sortOrder != nil {
		upd.SetSortOrder(*sortOrder)
	}
	res, err := upd.Save(ctx)
	if err != nil {
		if ent.IsConstraintError(err) {
			return nil, errors.New("конфликт уникальности категории")
		}
		return nil, err
	}
	return res, nil
}

func (c *adminRepository) CategoryHasDocuments(ctx context.Context, id string) (bool, error) {
	n, err := c.client.Documents.Query().Where(documents.CategoryTagEQ(id)).Count(ctx)
	return n > 0, err
}

func (c *adminRepository) DeleteCategory(ctx context.Context, id string) error {
	has, err := c.CategoryHasDocuments(ctx, id)
	if err != nil {
		return err
	}
	if has {
		return errors.New("нельзя удалить категорию с привязанными документами: сначала переназначьте или удалите документы")
	}
	return c.client.Category.DeleteOneID(id).Exec(ctx)
}

func (c *adminRepository) UploadFile(ctx context.Context, in CreateDocumentInput) (*ent.Documents, []*ent.Alias, error) {
	tx, err := c.client.Tx(ctx)
	if err != nil {
		return nil, nil, fmt.Errorf("starting transaction: %w", err)
	}

	builder := tx.Documents.Create().
		SetDocument(in.Document).
		SetRoute(in.Route).
		SetCategoryTag(in.CategoryTag).
		SetPublished(in.Published).
		SetRelatedIDs(in.RelatedIDs)
	if in.About != "" {
		builder.SetAbout(in.About)
	}
	if in.ShortDescription != "" {
		builder.SetShortDescription(in.ShortDescription)
	}
	if in.Instruction != "" {
		builder.SetInstruction(in.Instruction)
	}
	if in.Tip != "" {
		builder.SetTip(in.Tip)
	}
	if in.SeoTitle != "" {
		builder.SetSeoTitle(in.SeoTitle)
	}
	if in.MetaDescription != "" {
		builder.SetMetaDescription(in.MetaDescription)
	}
	if in.H1 != "" {
		builder.SetH1(in.H1)
	}
	if in.FileDocx != "" {
		builder.SetFileDocx(in.FileDocx)
	}
	if in.FilePdf != "" {
		builder.SetFilePdf(in.FilePdf)
	}

	res, err := builder.Save(ctx)
	if err != nil {
		_ = tx.Rollback()
		if ent.IsConstraintError(err) {
			return nil, nil, errors.New("документ с таким названием или route уже существует")
		}
		return nil, nil, fmt.Errorf("creating document: %w", err)
	}

	createdAliases := make([]*ent.Alias, 0, len(in.Aliases))
	for _, a := range in.Aliases {
		a = strings.TrimSpace(a)
		if a == "" {
			continue
		}
		al, err := tx.Alias.Create().SetAlias(a).SetDocumentID(res.ID).Save(ctx)
		if err != nil {
			_ = tx.Rollback()
			return nil, nil, fmt.Errorf("creating alias %q: %w", a, err)
		}
		createdAliases = append(createdAliases, al)
	}

	if err := tx.Commit(); err != nil {
		return nil, nil, fmt.Errorf("committing transaction: %w", err)
	}
	return res, createdAliases, nil
}

func (c *adminRepository) UpdateDocument(ctx context.Context, id int, in UpdateDocumentInput) (*ent.Documents, error) {
	tx, err := c.client.Tx(ctx)
	if err != nil {
		return nil, err
	}

	upd := tx.Documents.UpdateOneID(id)
	if in.Document != nil {
		upd.SetDocument(*in.Document)
	}
	if in.Route != nil {
		upd.SetRoute(*in.Route)
	}
	if in.CategoryTag != nil {
		upd.SetCategoryTag(*in.CategoryTag)
	}
	if in.About != nil {
		upd.SetAbout(*in.About)
	}
	if in.ShortDescription != nil {
		upd.SetShortDescription(*in.ShortDescription)
	}
	if in.Instruction != nil {
		upd.SetInstruction(*in.Instruction)
	}
	if in.Tip != nil {
		upd.SetTip(*in.Tip)
	}
	if in.SeoTitle != nil {
		upd.SetSeoTitle(*in.SeoTitle)
	}
	if in.MetaDescription != nil {
		upd.SetMetaDescription(*in.MetaDescription)
	}
	if in.H1 != nil {
		upd.SetH1(*in.H1)
	}
	if in.FileDocx != nil {
		upd.SetFileDocx(*in.FileDocx)
	}
	if in.ClearFileDocx {
		upd.ClearFileDocx()
	}
	if in.FilePdf != nil {
		upd.SetFilePdf(*in.FilePdf)
	}
	if in.ClearFilePdf {
		upd.ClearFilePdf()
	}
	if in.Published != nil {
		upd.SetPublished(*in.Published)
	}
	if in.RelatedIDs != nil {
		upd.SetRelatedIDs(*in.RelatedIDs)
	}

	if _, err := upd.Save(ctx); err != nil {
		_ = tx.Rollback()
		if ent.IsConstraintError(err) {
			return nil, errors.New("конфликт уникальности документа")
		}
		return nil, err
	}

	if in.Aliases != nil {
		if _, err := tx.Alias.Delete().Where(alias.DocumentIDEQ(id)).Exec(ctx); err != nil {
			_ = tx.Rollback()
			return nil, err
		}
		for _, a := range *in.Aliases {
			a = strings.TrimSpace(a)
			if a == "" {
				continue
			}
			if _, err := tx.Alias.Create().SetAlias(a).SetDocumentID(id).Save(ctx); err != nil {
				_ = tx.Rollback()
				return nil, err
			}
		}
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return c.GetDocumentAdmin(ctx, id)
}

func (c *adminRepository) DeleteDocument(ctx context.Context, id int) (*ent.Documents, error) {
	doc, err := c.GetDocumentAdmin(ctx, id)
	if err != nil {
		return nil, err
	}
	tx, err := c.client.Tx(ctx)
	if err != nil {
		return nil, err
	}
	if _, err := tx.Alias.Delete().Where(alias.DocumentIDEQ(id)).Exec(ctx); err != nil {
		_ = tx.Rollback()
		return nil, err
	}
	if _, err := tx.SlugRedirect.Delete().Where(slugredirect.DocumentIDEQ(id)).Exec(ctx); err != nil {
		_ = tx.Rollback()
		return nil, err
	}
	if err := tx.Documents.DeleteOneID(id).Exec(ctx); err != nil {
		_ = tx.Rollback()
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return doc, nil
}

func (c *adminRepository) GetDocumentAdmin(ctx context.Context, id int) (*ent.Documents, error) {
	return c.client.Documents.Query().Where(documents.IDEQ(id)).WithAliases().WithCategory().Only(ctx)
}

func (c *adminRepository) GetAllDocuments(ctx context.Context, q string, page, pageSize int, published *bool) ([]*ent.Documents, int, error) {
	preds := []predicate.Documents{}
	if published != nil {
		preds = append(preds, documents.PublishedEQ(*published))
	}
	if strings.TrimSpace(q) != "" {
		qq := strings.TrimSpace(q)
		preds = append(preds, documents.Or(
			documents.DocumentContainsFold(qq),
			documents.RouteContainsFold(qq),
			documents.HasAliasesWith(alias.AliasContainsFold(qq)),
		))
	}
	query := c.client.Documents.Query().WithAliases().WithCategory()
	if len(preds) > 0 {
		query = query.Where(preds...)
	}
	total, err := query.Clone().Count(ctx)
	if err != nil {
		return nil, 0, err
	}
	if page < 1 {
		page = 1
	}
	if pageSize < 1 {
		pageSize = 50
	}
	if pageSize > 200 {
		pageSize = 200
	}
	docs, err := query.Offset((page - 1) * pageSize).Limit(pageSize).Order(ent.Desc(documents.FieldUpdatedAt)).All(ctx)
	return docs, total, err
}

func (c *adminRepository) GetQuantityStats(ctx context.Context) (int, int, error) {
	docs, err := c.client.Documents.Query().Count(ctx)
	if err != nil {
		return 0, 0, err
	}
	cats, err := c.client.Category.Query().Count(ctx)
	if err != nil {
		return 0, 0, err
	}
	return docs, cats, nil
}

func (c *adminRepository) ReplaceAliases(ctx context.Context, docID int, aliases []string) ([]*ent.Alias, error) {
	tx, err := c.client.Tx(ctx)
	if err != nil {
		return nil, err
	}
	if _, err := tx.Alias.Delete().Where(alias.DocumentIDEQ(docID)).Exec(ctx); err != nil {
		_ = tx.Rollback()
		return nil, err
	}
	out := make([]*ent.Alias, 0, len(aliases))
	for _, a := range aliases {
		a = strings.TrimSpace(a)
		if a == "" {
			continue
		}
		al, err := tx.Alias.Create().SetDocumentID(docID).SetAlias(a).Save(ctx)
		if err != nil {
			_ = tx.Rollback()
			return nil, err
		}
		out = append(out, al)
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return out, nil
}

func (c *adminRepository) ListAliases(ctx context.Context, docID int) ([]*ent.Alias, error) {
	return c.client.Alias.Query().Where(alias.DocumentIDEQ(docID)).All(ctx)
}

func (c *adminRepository) DeleteAlias(ctx context.Context, aliasID int) error {
	return c.client.Alias.DeleteOneID(aliasID).Exec(ctx)
}

func (c *adminRepository) AddAlias(ctx context.Context, docID int, value string) (*ent.Alias, error) {
	return c.client.Alias.Create().SetDocumentID(docID).SetAlias(strings.TrimSpace(value)).Save(ctx)
}

func (c *adminRepository) SaveSlugRedirect(ctx context.Context, oldSlug string, docID int) error {
	oldSlug = strings.TrimSpace(oldSlug)
	if oldSlug == "" {
		return nil
	}
	// Не создавать петлю / цепочку: удалить редиректы, указывающие на новый slug как old.
	_, _ = c.client.SlugRedirect.Delete().Where(slugredirect.OldSlugEQ(oldSlug)).Exec(ctx)
	_, err := c.client.SlugRedirect.Create().SetOldSlug(oldSlug).SetDocumentID(docID).Save(ctx)
	if ent.IsConstraintError(err) {
		return c.client.SlugRedirect.Update().Where(slugredirect.OldSlugEQ(oldSlug)).SetDocumentID(docID).Exec(ctx)
	}
	return err
}

func (c *adminRepository) Analytics(ctx context.Context, period string) (map[string]any, error) {
	from := time.Now()
	switch period {
	case "today":
		y, m, d := from.Date()
		from = time.Date(y, m, d, 0, 0, 0, 0, from.Location())
	case "7d":
		from = from.AddDate(0, 0, -7)
	case "30d":
		from = from.AddDate(0, 0, -30)
	case "all":
		from = time.Time{}
	default:
		from = from.AddDate(0, 0, -7)
		period = "7d"
	}

	docCount, _ := c.client.Documents.Query().Count(ctx)
	catCount, _ := c.client.Category.Query().Count(ctx)
	publishedCount, _ := c.client.Documents.Query().Where(documents.PublishedEQ(true)).Count(ctx)

	var views, dDocx, dPdf int
	docs, err := c.client.Documents.Query().All(ctx)
	if err != nil {
		return nil, err
	}
	type topDoc struct {
		ID    int    `json:"id"`
		Title string `json:"title"`
		Views int    `json:"views"`
		Downs int    `json:"downloads"`
	}
	var top *topDoc
	for _, d := range docs {
		views += d.ViewsCount
		dDocx += d.DownloadsDocx
		dPdf += d.DownloadsPdf
		totalDown := d.DownloadsDocx + d.DownloadsPdf
		if top == nil || totalDown > top.Downs {
			top = &topDoc{ID: d.ID, Title: d.Document, Views: d.ViewsCount, Downs: totalDown}
		}
	}

	dlQ := c.client.DownloadEvent.Query()
	if !from.IsZero() {
		dlQ = dlQ.Where(downloadevent.CreatedAtGTE(from))
	}
	events, err := dlQ.All(ctx)
	if err != nil {
		return nil, err
	}
	periodDocx, periodPdf := 0, 0
	for _, e := range events {
		if e.Format == downloadevent.FormatPdf {
			periodPdf++
		} else {
			periodDocx++
		}
	}

	sq := c.client.SearchQuery.Query()
	if !from.IsZero() {
		sq = sq.Where(searchquery.CreatedAtGTE(from))
	}
	queries, err := sq.All(ctx)
	if err != nil {
		return nil, err
	}
	topMap := map[string]int{}
	emptyMap := map[string]int{}
	for _, q := range queries {
		topMap[q.Query]++
		if q.Empty {
			emptyMap[q.Query]++
		}
	}

	conversion := 0.0
	if views > 0 {
		conversion = float64(dDocx+dPdf) / float64(views) * 100
	}

	return map[string]any{
		"period":            period,
		"docQuantity":       docCount,
		"categoryQuantity":  catCount,
		"publishedQuantity": publishedCount,
		"viewsTotal":        views,
		"downloadsDocxTotal": dDocx,
		"downloadsPdfTotal":  dPdf,
		"downloadsDocxPeriod": periodDocx,
		"downloadsPdfPeriod":  periodPdf,
		"downloadsToday":      periodDocx + periodPdf,
		"conversionPercent":   conversion,
		"topDocument":         top,
		"topQueries":          mapToStats(topMap, 15),
		"emptyQueries":        mapToStats(emptyMap, 15),
	}, nil
}

func mapToStats(m map[string]int, limit int) []repository.QueryStat {
	type kv struct {
		k string
		v int
	}
	arr := make([]kv, 0, len(m))
	for k, v := range m {
		arr = append(arr, kv{k, v})
	}
	for i := 0; i < len(arr); i++ {
		for j := i + 1; j < len(arr); j++ {
			if arr[j].v > arr[i].v || (arr[j].v == arr[i].v && arr[j].k < arr[i].k) {
				arr[i], arr[j] = arr[j], arr[i]
			}
		}
	}
	if len(arr) > limit {
		arr = arr[:limit]
	}
	out := make([]repository.QueryStat, 0, len(arr))
	for _, a := range arr {
		out = append(out, repository.QueryStat{Query: a.k, Count: a.v})
	}
	return out
}
