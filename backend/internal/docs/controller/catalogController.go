package controller

import (
	"credits/internal/docs/service"
	"fmt"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type CatalogController struct {
	service service.CatalogService
}

func NewCatalogController(s service.CatalogService) *CatalogController {
	return &CatalogController{service: s}
}

func (h *CatalogController) RegisterRoutes(rg *gin.RouterGroup) {
	catalog := rg.Group("/catalog")
	{
		catalog.POST("/getDocuments", h.GetDocsFromCategory)
		catalog.GET("/categories", h.GetCategories)
		catalog.GET("/getDoc", h.GetFile)
		catalog.GET("/search", h.Search)
		catalog.GET("/categoryfromtag", h.GetCategoryFromTag)
		catalog.GET("/docfromid", h.GetDocFromID)
		catalog.GET("/doc", h.GetDocByRoute)
	}
}

func (h *CatalogController) RegisterSEORoutes(r *gin.Engine) {
	r.GET("/sitemap.xml", h.Sitemap)
	r.GET("/robots.txt", h.Robots)
}

func (h *CatalogController) GetDocsFromCategory(c *gin.Context) {
	type tag struct {
		Tag      string `json:"tag"`
		Page     int    `json:"page"`
		PageSize int    `json:"pageSize"`
	}
	var req tag
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный запрос"})
		return
	}
	if req.Page == 0 {
		req.Page = 1
	}
	if req.PageSize == 0 {
		req.PageSize = 100
	}
	documents, total, err := h.service.GetDocsFromCategory(c.Request.Context(), req.Tag, req.Page, req.PageSize)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Не удалось получить документы"})
		return
	}
	c.Header("X-Total-Count", strconv.Itoa(total))
	// Обратная совместимость: клиент ожидает массив документов.
	c.JSON(http.StatusOK, documents)
}

func (h *CatalogController) GetCategories(c *gin.Context) {
	categories, err := h.service.GetCategories(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Не удалось получить категории"})
		return
	}
	c.JSON(http.StatusOK, categories)
}

func (h *CatalogController) GetFile(c *gin.Context) {
	docName := c.Query("route")
	if docName == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "параметр route обязателен"})
		return
	}
	format := c.Query("format")
	sessionKey, _ := c.Cookie("vb_sid")
	if sessionKey == "" {
		sessionKey = c.GetHeader("X-Session-Key")
	}

	filePath, downloadName, contentType, _, _, err := h.service.GetFilePath(c.Request.Context(), docName, format, sessionKey)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Файл не найден"})
		return
	}

	c.Header("Content-Type", contentType)
	c.Header("X-Content-Type-Options", "nosniff")
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=%q", downloadName))
	c.File(filePath)
}

func (h *CatalogController) Search(c *gin.Context) {
	q := strings.TrimSpace(c.Query("str"))
	if q == "" {
		c.JSON(http.StatusOK, []any{})
		return
	}
	res, err := h.service.Search(c.Request.Context(), q)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Ошибка поиска"})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *CatalogController) GetCategoryFromTag(c *gin.Context) {
	res, err := h.service.GetCategoryFromTag(c.Request.Context(), c.Query("tag"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Категория не найдена"})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *CatalogController) GetDocFromID(c *gin.Context) {
	s := c.Query("id")
	n, err := strconv.Atoi(s)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Невалидный id документа"})
		return
	}
	recordView := c.Query("noview") != "1"
	res, err := h.service.GetDocFromID(c.Request.Context(), n, recordView)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Документ не найден"})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *CatalogController) GetDocByRoute(c *gin.Context) {
	route := c.Query("route")
	if route == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "параметр route обязателен"})
		return
	}
	res, id, err := h.service.GetDocByRoute(c.Request.Context(), route, c.Query("noview") != "1")
	if err != nil {
		if strings.HasPrefix(err.Error(), "redirect:") {
			c.JSON(http.StatusOK, gin.H{"redirectToId": id, "status": 301})
			return
		}
		c.JSON(http.StatusNotFound, gin.H{"error": "Документ не найден"})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *CatalogController) Sitemap(c *gin.Context) {
	base := os.Getenv("PUBLIC_BASE_URL")
	if base == "" {
		base = "https://all-documents.ru"
	}
	base = strings.TrimRight(base, "/")

	docs, cats, err := h.service.Sitemap(c.Request.Context())
	if err != nil {
		c.String(http.StatusBadGateway, "sitemap unavailable")
		return
	}

	var b strings.Builder
	b.WriteString(`<?xml version="1.0" encoding="UTF-8"?>`)
	b.WriteString(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`)
	b.WriteString("<url><loc>" + base + "/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>")
	for _, cat := range cats {
		loc := fmt.Sprintf("%s/catalog/%s", base, cat.ID)
		last := cat.UpdatedAt.UTC().Format(time.RFC3339)
		b.WriteString("<url><loc>" + loc + "</loc><lastmod>" + last + "</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>")
	}
	for _, d := range docs {
		loc := fmt.Sprintf("%s/documents/%d", base, d.ID)
		last := d.UpdatedAt.UTC().Format(time.RFC3339)
		b.WriteString("<url><loc>" + loc + "</loc><lastmod>" + last + "</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>")
	}
	b.WriteString("</urlset>")
	c.Data(http.StatusOK, "application/xml; charset=utf-8", []byte(b.String()))
}

func (h *CatalogController) Robots(c *gin.Context) {
	base := os.Getenv("PUBLIC_BASE_URL")
	if base == "" {
		base = "https://all-documents.ru"
	}
	base = strings.TrimRight(base, "/")
	body := fmt.Sprintf("User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\nSitemap: %s/sitemap.xml\n", base)
	c.Data(http.StatusOK, "text/plain; charset=utf-8", []byte(body))
}
