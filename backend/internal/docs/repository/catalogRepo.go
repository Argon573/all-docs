package repository

import (
	"context"
	"credits/ent"
	"credits/ent/alias"
	"credits/ent/category"
	"credits/ent/documents"
	"credits/ent/downloadevent"
	"credits/ent/predicate"
	"credits/ent/searchquery"
	"credits/ent/slugredirect"
	"credits/pkg/search"
	"fmt"
	"sort"
	"strings"
	"time"
)

type DocumentCategoryResult struct {
	Document       *ent.Documents
	CategoryRoute  string
	ResolvedFormat string
	FileName       string
}

type CatalogRepository interface {
	GetDocsFromCategory(ctx context.Context, tag string, page, pageSize int, publishedOnly bool) ([]*ent.Documents, int, error)
	GetCategories(ctx context.Context, publishedOnly bool) ([]*ent.Category, error)
	CountDocsInCategory(ctx context.Context, tag string, publishedOnly bool) (int, error)
	ResolveDownload(ctx context.Context, route, format string) (*DocumentCategoryResult, error)
	Search(ctx context.Context, request string, publishedOnly bool) ([]*ent.Documents, error)
	GetCategoryFromTag(ctx context.Context, tag string) (*ent.Category, error)
	GetDocFromID(ctx context.Context, id int, publishedOnly bool) (*ent.Documents, error)
	GetDocByRoute(ctx context.Context, route string, publishedOnly bool) (*ent.Documents, error)
	GetDocsByIDs(ctx context.Context, ids []int, publishedOnly bool) ([]*ent.Documents, error)
	GetRelatedFallback(ctx context.Context, categoryTag string, excludeID int, limit int) ([]*ent.Documents, error)
	RecordSearch(ctx context.Context, query string, results int) error
	RecordView(ctx context.Context, docID int) error
	RecordDownload(ctx context.Context, docID int, format, sessionKey string, window time.Duration) (counted bool, err error)
	GetRedirect(ctx context.Context, oldSlug string) (*ent.SlugRedirect, error)
	ListPublishedForSitemap(ctx context.Context) (docs []*ent.Documents, cats []*ent.Category, err error)
	AnalyticsSummary(ctx context.Context, from time.Time) (views, downloadsDocx, downloadsPdf int, topQueries []QueryStat, emptyQueries []QueryStat, err error)
}

type QueryStat struct {
	Query string `json:"query"`
	Count int    `json:"count"`
}

type catalogRepo struct {
	client *ent.Client
}

func NewCatalogRepository(client *ent.Client) CatalogRepository {
	return &catalogRepo{client: client}
}

func (r *catalogRepo) GetDocsFromCategory(ctx context.Context, tag string, page, pageSize int, publishedOnly bool) ([]*ent.Documents, int, error) {
	preds := []predicate.Documents{documents.CategoryTagEQ(tag)}
	if publishedOnly {
		preds = append(preds, documents.PublishedEQ(true))
	}
	q := r.client.Documents.Query().Where(preds...)
	total, err := q.Clone().Count(ctx)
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
	docs, err := q.Offset((page - 1) * pageSize).Limit(pageSize).Order(ent.Asc(documents.FieldDocument)).All(ctx)
	return docs, total, err
}

func (r *catalogRepo) GetCategories(ctx context.Context, publishedOnly bool) ([]*ent.Category, error) {
	q := r.client.Category.Query()
	if publishedOnly {
		q = q.Where(category.PublishedEQ(true))
	}
	return q.Order(ent.Asc(category.FieldSortOrder), ent.Asc(category.FieldCategory)).All(ctx)
}

func (r *catalogRepo) CountDocsInCategory(ctx context.Context, tag string, publishedOnly bool) (int, error) {
	q := r.client.Documents.Query().Where(documents.CategoryTagEQ(tag))
	if publishedOnly {
		q = q.Where(documents.PublishedEQ(true))
	}
	return q.Count(ctx)
}

func (r *catalogRepo) ResolveDownload(ctx context.Context, route, format string) (*DocumentCategoryResult, error) {
	doc, err := r.client.Documents.Query().
		Where(documents.Or(documents.RouteEQ(route)), documents.PublishedEQ(true)).
		WithCategory().
		Only(ctx)
	if err != nil {
		// Fallback: поиск по slug без расширения / Exact route среди опубликованных.
		doc, err = r.findPublishedByRouteOrSlug(ctx, route)
		if err != nil {
			return nil, err
		}
	}
	if doc.Edges.Category == nil {
		return nil, fmt.Errorf("категория для документа не найдена")
	}

	docxName := ""
	pdfName := ""
	if doc.FileDocx != nil {
		docxName = *doc.FileDocx
	}
	if doc.FilePdf != nil {
		pdfName = *doc.FilePdf
	}
	if docxName == "" && pdfName == "" {
		if strings.EqualFold(filepathExt(doc.Route), ".pdf") {
			pdfName = doc.Route
		} else {
			docxName = doc.Route
		}
	}

	format = strings.ToLower(strings.TrimSpace(format))
	fileName := ""
	resolved := ""

	pickDoc := func() {
		if docxName == "" {
			return
		}
		fileName = docxName
		resolved = strings.TrimPrefix(strings.ToLower(filepathExt(fileName)), ".")
		if resolved == "" {
			resolved = "docx"
		}
	}
	pickPdf := func() {
		if pdfName == "" {
			return
		}
		fileName = pdfName
		resolved = "pdf"
	}

	switch format {
	case "pdf":
		pickPdf()
	case "docx", "doc":
		pickDoc()
	case "":
		pickDoc()
		if fileName == "" {
			pickPdf()
		}
	default:
		return nil, fmt.Errorf("неподдерживаемый формат")
	}

	if fileName == "" {
		return nil, fmt.Errorf("файл запрошенного формата не загружен")
	}

	return &DocumentCategoryResult{
		Document:       doc,
		CategoryRoute:  doc.Edges.Category.Route,
		ResolvedFormat: resolved,
		FileName:       fileName,
	}, nil
}

func (r *catalogRepo) findPublishedByRouteOrSlug(ctx context.Context, route string) (*ent.Documents, error) {
	docs, err := r.client.Documents.Query().
		Where(documents.PublishedEQ(true)).
		WithCategory().
		All(ctx)
	if err != nil {
		return nil, err
	}
	for _, d := range docs {
		if d.Route == route {
			return d, nil
		}
		base := d.Route
		if i := strings.LastIndex(base, "."); i > 0 {
			base = base[:i]
		}
		if strings.EqualFold(base, route) {
			return d, nil
		}
	}
	return nil, fmt.Errorf("документ не найден")
}

func filepathExt(name string) string {
	i := strings.LastIndex(name, ".")
	if i < 0 {
		return ""
	}
	return name[i:]
}

func (r *catalogRepo) Search(ctx context.Context, request string, publishedOnly bool) ([]*ent.Documents, error) {
	norm := search.Normalize(request)
	if norm == "" {
		return []*ent.Documents{}, nil
	}

	q := r.client.Documents.Query().WithAliases()
	if publishedOnly {
		q = q.Where(documents.PublishedEQ(true))
	}

	// Кандидаты: по названию или по алиасу.
	words := search.SignificantWords(norm)
	var preds []predicate.Documents
	preds = append(preds, documents.DocumentContainsFold(norm))
	for _, w := range words {
		if len([]rune(w)) >= 2 {
			preds = append(preds, documents.DocumentContainsFold(w))
		}
	}
	aliasPreds := make([]predicate.Alias, 0, 1+len(words))
	aliasPreds = append(aliasPreds, alias.AliasContainsFold(norm))
	for _, w := range words {
		if len([]rune(w)) >= 2 {
			aliasPreds = append(aliasPreds, alias.AliasContainsFold(w))
		}
	}
	preds = append(preds, documents.HasAliasesWith(alias.Or(aliasPreds...)))

	docs, err := q.Where(documents.Or(preds...)).Limit(300).All(ctx)
	if err != nil {
		return nil, err
	}

	// Для коротких/опечаточных запросов — добираем ограниченный пул для fuzzy.
	if len(docs) < 20 && len([]rune(norm)) >= 4 {
		extra, err := r.client.Documents.Query().WithAliases().
			Where(func() predicate.Documents {
				if publishedOnly {
					return documents.PublishedEQ(true)
				}
				return documents.IDNEQ(0)
			}()).
			Limit(200).All(ctx)
		if err == nil {
			seen := map[int]struct{}{}
			for _, d := range docs {
				seen[d.ID] = struct{}{}
			}
			for _, d := range extra {
				if _, ok := seen[d.ID]; !ok {
					docs = append(docs, d)
				}
			}
		}
	}

	type scored struct {
		doc   *ent.Documents
		score int
	}
	var ranked []scored
	for _, d := range docs {
		aliases := make([]string, 0, len(d.Edges.Aliases))
		for _, a := range d.Edges.Aliases {
			aliases = append(aliases, a.Alias)
		}
		sc, ok := search.Score(norm, d.Document, aliases)
		if ok {
			ranked = append(ranked, scored{doc: d, score: sc})
		}
	}
	sort.SliceStable(ranked, func(i, j int) bool {
		if ranked[i].score != ranked[j].score {
			return ranked[i].score < ranked[j].score
		}
		return ranked[i].doc.Document < ranked[j].doc.Document
	})

	out := make([]*ent.Documents, 0, len(ranked))
	seen := map[int]struct{}{}
	for _, item := range ranked {
		if _, ok := seen[item.doc.ID]; ok {
			continue
		}
		seen[item.doc.ID] = struct{}{}
		out = append(out, item.doc)
	}
	return out, nil
}

func (r *catalogRepo) GetCategoryFromTag(ctx context.Context, tag string) (*ent.Category, error) {
	return r.client.Category.Query().Where(category.IDEQ(tag)).Only(ctx)
}

func (r *catalogRepo) GetDocFromID(ctx context.Context, id int, publishedOnly bool) (*ent.Documents, error) {
	q := r.client.Documents.Query().Where(documents.IDEQ(id)).WithCategory().WithAliases()
	if publishedOnly {
		q = q.Where(documents.PublishedEQ(true))
	}
	return q.Only(ctx)
}

func (r *catalogRepo) GetDocByRoute(ctx context.Context, route string, publishedOnly bool) (*ent.Documents, error) {
	q := r.client.Documents.Query().Where(documents.RouteEQ(route)).WithCategory().WithAliases()
	if publishedOnly {
		q = q.Where(documents.PublishedEQ(true))
	}
	doc, err := q.Only(ctx)
	if err == nil {
		return doc, nil
	}
	// Поиск по slug без расширения.
	all, err2 := r.client.Documents.Query().WithCategory().WithAliases().All(ctx)
	if err2 != nil {
		return nil, err
	}
	for _, d := range all {
		if publishedOnly && !d.Published {
			continue
		}
		base := d.Route
		if i := strings.LastIndex(base, "."); i > 0 {
			base = base[:i]
		}
		if strings.EqualFold(base, route) || strings.EqualFold(d.Route, route) {
			return d, nil
		}
	}
	return nil, err
}

func (r *catalogRepo) GetDocsByIDs(ctx context.Context, ids []int, publishedOnly bool) ([]*ent.Documents, error) {
	if len(ids) == 0 {
		return []*ent.Documents{}, nil
	}
	q := r.client.Documents.Query().Where(documents.IDIn(ids...))
	if publishedOnly {
		q = q.Where(documents.PublishedEQ(true))
	}
	return q.All(ctx)
}

func (r *catalogRepo) GetRelatedFallback(ctx context.Context, categoryTag string, excludeID int, limit int) ([]*ent.Documents, error) {
	return r.client.Documents.Query().
		Where(
			documents.CategoryTagEQ(categoryTag),
			documents.PublishedEQ(true),
			documents.IDNEQ(excludeID),
		).
		Limit(limit).
		Order(ent.Desc(documents.FieldViewsCount)).
		All(ctx)
}

func (r *catalogRepo) RecordSearch(ctx context.Context, query string, results int) error {
	norm := search.Normalize(query)
	if norm == "" {
		return nil
	}
	_, err := r.client.SearchQuery.Create().
		SetQuery(norm).
		SetResultsCount(results).
		SetEmpty(results == 0).
		Save(ctx)
	return err
}

func (r *catalogRepo) RecordView(ctx context.Context, docID int) error {
	return r.client.Documents.UpdateOneID(docID).AddViewsCount(1).Exec(ctx)
}

func (r *catalogRepo) RecordDownload(ctx context.Context, docID int, format, sessionKey string, window time.Duration) (bool, error) {
	format = strings.ToLower(format)
	if format == "doc" {
		format = "docx"
	}
	if sessionKey != "" && window > 0 {
		since := time.Now().Add(-window)
		n, err := r.client.DownloadEvent.Query().Where(
			downloadevent.DocumentIDEQ(docID),
			downloadevent.FormatEQ(downloadevent.Format(format)),
			downloadevent.SessionKeyEQ(sessionKey),
			downloadevent.CreatedAtGTE(since),
		).Count(ctx)
		if err != nil {
			return false, err
		}
		if n > 0 {
			return false, nil
		}
	}

	_, err := r.client.DownloadEvent.Create().
		SetDocumentID(docID).
		SetFormat(downloadevent.Format(format)).
		SetNillableSessionKey(strPtr(sessionKey)).
		Save(ctx)
	if err != nil {
		return false, err
	}

	upd := r.client.Documents.UpdateOneID(docID)
	if format == "pdf" {
		upd.AddDownloadsPdf(1)
	} else {
		upd.AddDownloadsDocx(1)
	}
	return true, upd.Exec(ctx)
}

func strPtr(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

func (r *catalogRepo) GetRedirect(ctx context.Context, oldSlug string) (*ent.SlugRedirect, error) {
	return r.client.SlugRedirect.Query().
		Where(slugredirect.OldSlugEQ(oldSlug)).
		WithDocument().
		Only(ctx)
}

func (r *catalogRepo) ListPublishedForSitemap(ctx context.Context) ([]*ent.Documents, []*ent.Category, error) {
	docs, err := r.client.Documents.Query().Where(documents.PublishedEQ(true)).All(ctx)
	if err != nil {
		return nil, nil, err
	}
	cats, err := r.client.Category.Query().Where(category.PublishedEQ(true)).All(ctx)
	if err != nil {
		return nil, nil, err
	}
	return docs, cats, nil
}

func (r *catalogRepo) AnalyticsSummary(ctx context.Context, from time.Time) (int, int, int, []QueryStat, []QueryStat, error) {
	docs, err := r.client.Documents.Query().All(ctx)
	if err != nil {
		return 0, 0, 0, nil, nil, err
	}
	views, dDocx, dPdf := 0, 0, 0
	for _, d := range docs {
		views += d.ViewsCount
		dDocx += d.DownloadsDocx
		dPdf += d.DownloadsPdf
	}

	// Периодные скачивания.
	periodDownloads, err := r.client.DownloadEvent.Query().Where(downloadevent.CreatedAtGTE(from)).All(ctx)
	if err != nil {
		return 0, 0, 0, nil, nil, err
	}
	pDocx, pPdf := 0, 0
	for _, e := range periodDownloads {
		if e.Format == downloadevent.FormatPdf {
			pPdf++
		} else {
			pDocx++
		}
	}
	_ = pDocx
	_ = pPdf

	type agg struct {
		q string
		n int
	}
	topMap := map[string]int{}
	emptyMap := map[string]int{}
	queries, err := r.client.SearchQuery.Query().Where(searchquery.CreatedAtGTE(from)).All(ctx)
	if err != nil {
		return 0, 0, 0, nil, nil, err
	}
	for _, q := range queries {
		topMap[q.Query]++
		if q.Empty {
			emptyMap[q.Query]++
		}
	}
	top := mapToSorted(topMap, 20)
	empty := mapToSorted(emptyMap, 20)

	// Для периода возвращаем period download counts в downloads fields через пересчёт.
	return views, pDocx, pPdf, top, empty, nil
}

func mapToSorted(m map[string]int, limit int) []QueryStat {
	out := make([]QueryStat, 0, len(m))
	for k, v := range m {
		out = append(out, QueryStat{Query: k, Count: v})
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].Count != out[j].Count {
			return out[i].Count > out[j].Count
		}
		return out[i].Query < out[j].Query
	})
	if len(out) > limit {
		out = out[:limit]
	}
	return out
}
