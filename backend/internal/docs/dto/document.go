package dto

import (
	"path/filepath"
	"strings"
	"time"

	"credits/ent"
)

type DocumentPublic struct {
	ID               int        `json:"id"`
	Document         string     `json:"document"`
	Route            string     `json:"route"`
	Slug             string     `json:"slug"`
	CategoryTag      string     `json:"categoryTag"`
	CategoryName     string     `json:"categoryName,omitempty"`
	CategoryRoute    string     `json:"categoryRoute,omitempty"`
	About            *string    `json:"about,omitempty"`
	ShortDescription *string    `json:"shortDescription,omitempty"`
	Instruction      *string    `json:"instruction,omitempty"`
	Tip              *string    `json:"tip,omitempty"`
	SeoTitle         *string    `json:"seoTitle,omitempty"`
	MetaDescription  *string    `json:"metaDescription,omitempty"`
	H1               *string    `json:"h1,omitempty"`
	Formats          []string   `json:"formats"`
	HasDocx          bool       `json:"hasDocx"`
	HasPdf           bool       `json:"hasPdf"`
	Published        bool       `json:"published"`
	UpdatedAt        time.Time  `json:"updatedAt"`
	CreatedAt        time.Time  `json:"createdAt"`
	Aliases          []string   `json:"aliases,omitempty"`
	Related          []DocLink  `json:"related,omitempty"`
	ViewsCount       int        `json:"viewsCount,omitempty"`
	DownloadsDocx    int        `json:"downloadsDocx,omitempty"`
	DownloadsPdf     int        `json:"downloadsPdf,omitempty"`
	RelatedIDs       []int      `json:"relatedIDs,omitempty"`
}

type DocLink struct {
	ID       int    `json:"id"`
	Document string `json:"document"`
	Route    string `json:"route"`
	Slug     string `json:"slug"`
}

type CategoryPublic struct {
	ID          string    `json:"id"`
	Category    string    `json:"category"`
	Route       string    `json:"route"`
	Description *string   `json:"description,omitempty"`
	Published   bool      `json:"published"`
	SortOrder   int       `json:"sortOrder"`
	DocCount    int       `json:"docCount,omitempty"`
	UpdatedAt   time.Time `json:"updatedAt,omitempty"`
}

func SlugFromRoute(route string) string {
	base := filepath.Base(route)
	ext := filepath.Ext(base)
	if ext == "" {
		return base
	}
	return strings.TrimSuffix(base, ext)
}

func FormatsOf(d *ent.Documents) (formats []string, hasDocx, hasPdf bool) {
	if d.FileDocx != nil && *d.FileDocx != "" {
		ext := strings.ToLower(filepath.Ext(*d.FileDocx))
		if ext == ".pdf" {
			hasPdf = true
			formats = append(formats, "pdf")
		} else {
			hasDocx = true
			if ext == ".doc" {
				formats = append(formats, "doc")
			} else {
				formats = append(formats, "docx")
			}
		}
	}
	if d.FilePdf != nil && *d.FilePdf != "" {
		if !hasPdf {
			hasPdf = true
			formats = append(formats, "pdf")
		}
	}
	// Fallback на legacy route, если новые поля ещё не заполнены.
	if !hasDocx && !hasPdf && d.Route != "" {
		ext := strings.ToLower(filepath.Ext(d.Route))
		switch ext {
		case ".pdf":
			hasPdf = true
			formats = append(formats, "pdf")
		case ".doc":
			hasDocx = true
			formats = append(formats, "doc")
		default:
			hasDocx = true
			formats = append(formats, "docx")
		}
	}
	return
}

func FromDocument(d *ent.Documents, includeAdminStats bool) DocumentPublic {
	formats, hasDocx, hasPdf := FormatsOf(d)
	out := DocumentPublic{
		ID:               d.ID,
		Document:         d.Document,
		Route:            d.Route,
		Slug:             SlugFromRoute(d.Route),
		CategoryTag:      d.CategoryTag,
		About:            d.About,
		ShortDescription: d.ShortDescription,
		Instruction:      d.Instruction,
		Tip:              d.Tip,
		SeoTitle:         d.SeoTitle,
		MetaDescription:  d.MetaDescription,
		H1:               d.H1,
		Formats:          formats,
		HasDocx:          hasDocx,
		HasPdf:           hasPdf,
		Published:        d.Published,
		UpdatedAt:        d.UpdatedAt,
		CreatedAt:        d.CreatedAt,
		RelatedIDs:       d.RelatedIDs,
	}
	if d.Edges.Category != nil {
		out.CategoryName = d.Edges.Category.Category
		out.CategoryRoute = d.Edges.Category.Route
	}
	if len(d.Edges.Aliases) > 0 {
		out.Aliases = make([]string, 0, len(d.Edges.Aliases))
		for _, a := range d.Edges.Aliases {
			out.Aliases = append(out.Aliases, a.Alias)
		}
	}
	if includeAdminStats {
		out.ViewsCount = d.ViewsCount
		out.DownloadsDocx = d.DownloadsDocx
		out.DownloadsPdf = d.DownloadsPdf
	}
	return out
}

func FromCategory(c *ent.Category, docCount int) CategoryPublic {
	return CategoryPublic{
		ID:          c.ID,
		Category:    c.Category,
		Route:       c.Route,
		Description: c.Description,
		Published:   c.Published,
		SortOrder:   c.SortOrder,
		DocCount:    docCount,
		UpdatedAt:   c.UpdatedAt,
	}
}
