package adminController

import (
	"credits/internal/admin/adminService"
	"credits/internal/admin/middleware"
	"credits/pkg/auth"
	"credits/pkg/security"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type AdminController struct {
	service adminService.AdminService
}

func NewAdminController(s adminService.AdminService) *AdminController {
	return &AdminController{service: s}
}

func (h *AdminController) RegisterRoutes(rg *gin.RouterGroup, jwtSvc auth.JWT) {
	authGroup := rg.Group("/admin")
	authGroup.Use(security.RateLimit(20, time.Minute))
	{
		authGroup.POST("/auth", h.Auth)
		authGroup.POST("/checkToken", h.CheckToken)
		authGroup.POST("/logout", h.Logout)
	}

	protected := rg.Group("/admin")
	protected.Use(middleware.AuthMiddleware(jwtSvc))
	{
		protected.POST("/newCategory", h.AddNewCategory)
		protected.PUT("/category/:id", h.UpdateCategory)
		protected.DELETE("/category/:id", h.DeleteCategory)
		protected.GET("/delCategory", h.DeleteCategoryQuery) // backward compat

		protected.GET("/quantityStat", h.GetQuantityStats)
		protected.GET("/analytics", h.GetAnalytics)
		protected.GET("/categories", h.GetAllCategories)
		protected.GET("/getAllDocuments", h.GetAllDocuments)
		protected.GET("/document/:id", h.GetDocument)
		protected.POST("/uploadDocument", h.UploadFileHandler)
		protected.PUT("/document/:id", h.UpdateDocument)
		protected.DELETE("/document/:id", h.DeleteDocument)
		protected.GET("/delDoc", h.DeleteDocumentQuery) // backward compat

		protected.GET("/document/:id/aliases", h.ListAliases)
		protected.POST("/document/:id/aliases", h.AddAlias)
		protected.DELETE("/alias/:id", h.DeleteAlias)
	}
}

type AuthReq struct {
	Login    string `json:"login"`
	Password string `json:"pass"`
}

func (s *AdminController) Auth(c *gin.Context) {
	var reqObj AuthReq
	if err := c.ShouldBindJSON(&reqObj); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный запрос"})
		return
	}

	token, err := s.service.Auth(c.Request.Context(), reqObj.Login, reqObj.Password)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "неверный логин или пароль"})
		return
	}

	secure := gin.Mode() == gin.ReleaseMode
	c.SetSameSite(http.SameSiteStrictMode)
	c.SetCookie("token", token, 24*60*60, "/", "", secure, true)

	c.JSON(http.StatusOK, gin.H{"token": token})
}

func (s *AdminController) Logout(c *gin.Context) {
	secure := gin.Mode() == gin.ReleaseMode
	c.SetSameSite(http.SameSiteStrictMode)
	c.SetCookie("token", "", -1, "/", "", secure, true)
	c.JSON(http.StatusOK, gin.H{"status": true})
}

func (s *AdminController) CheckToken(c *gin.Context) {
	token := bearerOrCookie(c)
	if token == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Требуется авторизация"})
		return
	}
	res, err := s.service.CheckToken(c.Request.Context(), token)
	if err != nil || !res {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Требуется авторизация"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": true})
}

func bearerOrCookie(c *gin.Context) string {
	authHeader := c.GetHeader("Authorization")
	if strings.HasPrefix(authHeader, "Bearer ") {
		return strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
	}
	token, err := c.Cookie("token")
	if err != nil {
		return ""
	}
	return token
}

type NewCategoryReq struct {
	Tag         string `json:"tag"`
	Category    string `json:"category"`
	Route       string `json:"route"`
	Description string `json:"description"`
	SortOrder   int    `json:"sortOrder"`
}

func (s *AdminController) AddNewCategory(c *gin.Context) {
	var category NewCategoryReq
	if err := c.ShouldBindJSON(&category); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный запрос"})
		return
	}
	res, err := s.service.AddNewCategory(c.Request.Context(), category.Category, category.Tag, category.Route, category.Description, category.SortOrder)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (s *AdminController) UpdateCategory(c *gin.Context) {
	id := c.Param("id")
	var body struct {
		Category    string `json:"category"`
		Route       string `json:"route"`
		Description string `json:"description"`
		Published   *bool  `json:"published"`
		SortOrder   *int   `json:"sortOrder"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный запрос"})
		return
	}
	res, err := s.service.UpdateCategory(c.Request.Context(), id, body.Category, body.Route, body.Description, body.Published, body.SortOrder)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (s *AdminController) DeleteCategory(c *gin.Context) {
	id := c.Param("id")
	if err := s.service.DeleteCategory(c.Request.Context(), id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": true})
}

func (s *AdminController) DeleteCategoryQuery(c *gin.Context) {
	id := c.Query("id")
	if err := s.service.DeleteCategory(c.Request.Context(), id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": true})
}

func (c *AdminController) parseUploadMeta(ctx *gin.Context) adminService.UploadMeta {
	published := true
	if v := ctx.PostForm("published"); v != "" {
		published = v == "1" || strings.EqualFold(v, "true")
	}
	var related []int
	for _, part := range strings.Split(ctx.PostForm("related_ids"), ",") {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		if n, err := strconv.Atoi(part); err == nil {
			related = append(related, n)
		}
	}
	rawAliases := ctx.PostFormArray("aliases")
	var aliases []string
	if len(rawAliases) == 1 && strings.Contains(rawAliases[0], ",") {
		for _, a := range strings.Split(rawAliases[0], ",") {
			if t := strings.TrimSpace(a); t != "" {
				aliases = append(aliases, t)
			}
		}
	} else {
		for _, a := range rawAliases {
			if t := strings.TrimSpace(a); t != "" {
				aliases = append(aliases, t)
			}
		}
	}
	if single := ctx.PostForm("aliases"); single != "" && len(aliases) == 0 {
		for _, a := range strings.Split(single, ",") {
			if t := strings.TrimSpace(a); t != "" {
				aliases = append(aliases, t)
			}
		}
	}

	p := published
	return adminService.UploadMeta{
		CategoryTag:      ctx.PostForm("category_tag"),
		Document:         firstNonEmpty(ctx.PostForm("fileName"), ctx.PostForm("document")),
		Route:            ctx.PostForm("route"),
		About:            ctx.PostForm("about"),
		ShortDescription: ctx.PostForm("short_description"),
		Instruction:      ctx.PostForm("instruction"),
		Tip:              ctx.PostForm("tip"),
		SeoTitle:         ctx.PostForm("seo_title"),
		MetaDescription:  ctx.PostForm("meta_description"),
		H1:               ctx.PostForm("h1"),
		Published:        &p,
		Aliases:          aliases,
		RelatedIDs:       related,
	}
}

func firstNonEmpty(vals ...string) string {
	for _, v := range vals {
		if strings.TrimSpace(v) != "" {
			return v
		}
	}
	return ""
}

func (c *AdminController) UploadFileHandler(ctx *gin.Context) {
	ctx.Request.Body = http.MaxBytesReader(ctx.Writer, ctx.Request.Body, 21<<20)
	fileHeader, err := ctx.FormFile("file")
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Файл не передан"})
		return
	}
	meta := c.parseUploadMeta(ctx)
	fileStream, err := fileHeader.Open()
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Не удалось открыть файл"})
		return
	}
	defer fileStream.Close()

	doc, aliasList, err := c.service.UploadFile(ctx.Request.Context(), meta, fileHeader.Filename, fileStream)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{
		"message":  "Файл успешно загружен",
		"document": doc,
		"aliases":  aliasList,
	})
}

func (c *AdminController) UpdateDocument(ctx *gin.Context) {
	id, err := strconv.Atoi(ctx.Param("id"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "Невалидный id"})
		return
	}
	ctx.Request.Body = http.MaxBytesReader(ctx.Writer, ctx.Request.Body, 21<<20)

	meta := adminService.UploadMeta{}
	ct := ctx.ContentType()
	if strings.Contains(ct, "multipart/form-data") {
		meta = c.parseUploadMeta(ctx)
	} else {
		var body struct {
			Document         string   `json:"document"`
			Route            string   `json:"route"`
			CategoryTag      string   `json:"categoryTag"`
			About            string   `json:"about"`
			ShortDescription string   `json:"shortDescription"`
			Instruction      string   `json:"instruction"`
			Tip              string   `json:"tip"`
			SeoTitle         string   `json:"seoTitle"`
			MetaDescription  string   `json:"metaDescription"`
			H1               string   `json:"h1"`
			Published        *bool    `json:"published"`
			Aliases          []string `json:"aliases"`
			RelatedIDs       []int    `json:"relatedIDs"`
		}
		if err := ctx.ShouldBindJSON(&body); err != nil {
			ctx.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный запрос"})
			return
		}
		meta = adminService.UploadMeta{
			Document: body.Document, Route: body.Route, CategoryTag: body.CategoryTag,
			About: body.About, ShortDescription: body.ShortDescription, Instruction: body.Instruction,
			Tip: body.Tip, SeoTitle: body.SeoTitle, MetaDescription: body.MetaDescription, H1: body.H1,
			Published: body.Published, Aliases: body.Aliases, RelatedIDs: body.RelatedIDs,
		}
	}

	var replace ioReader
	var replaceName string
	if fh, err := ctx.FormFile("file"); err == nil {
		f, err := fh.Open()
		if err == nil {
			replace = f
			replaceName = fh.Filename
			defer f.Close()
		}
	}

	doc, err := c.service.UpdateDocument(ctx.Request.Context(), id, meta, replace, replaceName, ctx.PostForm("clear_format"))
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, doc)
}

// tiny alias to avoid importing io in signature noise
type ioReader interface {
	Read(p []byte) (n int, err error)
}

func (s *AdminController) DeleteDocument(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Невалидный id"})
		return
	}
	if err := s.service.DeleteDocument(c.Request.Context(), id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": true})
}

func (s *AdminController) DeleteDocumentQuery(c *gin.Context) {
	id, err := strconv.Atoi(c.Query("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Невалидный id"})
		return
	}
	if err := s.service.DeleteDocument(c.Request.Context(), id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": true})
}

func (s *AdminController) GetDocument(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Невалидный id"})
		return
	}
	doc, err := s.service.GetDocument(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, doc)
}

func (s *AdminController) GetQuantityStats(c *gin.Context) {
	doc, category, err := s.service.GetQuantityStats(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Не удалось получить статистику"})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"docQuantity":      doc,
		"categoryQuantity": category,
	})
}

func (s *AdminController) GetAnalytics(c *gin.Context) {
	period := c.DefaultQuery("period", "7d")
	res, err := s.service.GetAnalytics(c.Request.Context(), period)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Не удалось получить аналитику"})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (s *AdminController) GetAllCategories(c *gin.Context) {
	res, err := s.service.GetAllCategories(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Не удалось получить категории"})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (s *AdminController) GetAllDocuments(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("pageSize", "50"))
	q := c.Query("q")
	var published *bool
	if v := c.Query("published"); v != "" {
		b := v == "1" || strings.EqualFold(v, "true")
		published = &b
	}
	res, total, err := s.service.GetAllDocuments(c.Request.Context(), q, page, pageSize, published)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Не удалось получить документы"})
		return
	}
	// Обратная совместимость: раньше возвращался массив.
	if c.Query("page") == "" && c.Query("q") == "" {
		c.JSON(http.StatusOK, res)
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": res, "total": total, "page": page, "pageSize": pageSize})
}

func (s *AdminController) ListAliases(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Невалидный id"})
		return
	}
	list, err := s.service.ListAliases(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, list)
}

func (s *AdminController) AddAlias(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Невалидный id"})
		return
	}
	var body struct {
		Alias string `json:"alias"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный запрос"})
		return
	}
	al, err := s.service.AddAlias(c.Request.Context(), id, body.Alias)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, al)
}

func (s *AdminController) DeleteAlias(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Невалидный id"})
		return
	}
	if err := s.service.DeleteAlias(c.Request.Context(), id); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": true})
}
