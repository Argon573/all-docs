package main

import (
	"context"
	"database/sql"
	"log"
	"os"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"

	"credits/ent"
	"credits/ent/migrate"
	"credits/internal/docs/controller"
	"credits/internal/docs/repository"
	"credits/internal/docs/service"

	"credits/internal/admin/adminController"
	"credits/internal/admin/adminRepository"
	"credits/internal/admin/adminService"
	"credits/internal/config"
	"credits/pkg/auth"
	"credits/pkg/security"
)

func getAllowedOrigins() []string {
	originsEnv := os.Getenv("ALLOWED_ORIGINS")
	if originsEnv == "" {
		return []string{"http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174", "http://127.0.0.1:5174"}
	}
	parts := strings.Split(originsEnv, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if t := strings.TrimSpace(p); t != "" {
			out = append(out, t)
		}
	}
	return out
}

func backfillFiles(db *sql.DB) {
	stmts := []string{
		`UPDATE documents SET file_docx = route WHERE file_docx IS NULL AND file_pdf IS NULL AND lower(route) NOT LIKE '%.pdf'`,
		`UPDATE documents SET file_pdf = route WHERE file_docx IS NULL AND file_pdf IS NULL AND lower(route) LIKE '%.pdf'`,
	}
	for _, s := range stmts {
		if _, err := db.Exec(s); err != nil {
			log.Printf("backfill warning: %v", err)
		}
	}
}

func main() {
	// Локальные секреты из .env (не коммитятся). Уже заданные ENV не перезаписываются.
	config.LoadDotEnv(".env", "../.env")

	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("DATABASE_URL is required (см. .env.example)")
	}

	secret := os.Getenv("JWT_SECRET")
	if secret == "" || secret == "xxx" {
		log.Fatal("JWT_SECRET must be set to a strong non-placeholder value")
	}

	if os.Getenv("APP_ENV") == "production" || os.Getenv("APP_ENV") == "prod" {
		gin.SetMode(gin.ReleaseMode)
	}

	client, err := ent.Open("postgres", dsn)
	if err != nil {
		log.Fatalf("failed opening connection to postgres: %v", err)
	}
	defer client.Close()

	ctx := context.Background()

	sqlDB, err := sql.Open("postgres", dsn)
	if err != nil {
		log.Fatalf("failed opening sql db: %v", err)
	}
	defer sqlDB.Close()

	// Сначала безопасный SQL для NOT NULL-колонок на существующих строках.
	runSafeSQLMigration(sqlDB)

	// Безопасная схема: без DropColumn/DropIndex.
	if err := client.Schema.Create(ctx, migrate.WithForeignKeys(true)); err != nil {
		log.Fatalf("failed creating schema resources: %v", err)
	}
	log.Println("Схема БД актуальна")
	backfillFiles(sqlDB)

	Catalogrepo := repository.NewCatalogRepository(client)
	CatalogSrvc := service.NewCatalogService(Catalogrepo)
	CatalogController := controller.NewCatalogController(CatalogSrvc)

	adminAuth := auth.NewService(secret)
	adminRepo := adminRepository.NewAdminRepository(client)
	adminSrvc := adminService.NewAdminService(adminRepo, adminAuth, Catalogrepo)
	adminCtrl := adminController.NewAdminController(adminSrvc)

	r := gin.New()
	r.Use(gin.Recovery())
	r.Use(gin.Logger())
	r.Use(security.HeadersMiddleware())
	r.MaxMultipartMemory = 21 << 20

	r.Use(cors.New(cors.Config{
		AllowOrigins:     getAllowedOrigins(),
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization", "X-Session-Key"},
		ExposeHeaders:    []string{"Content-Length", "Content-Disposition", "X-Total-Count"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	CatalogController.RegisterSEORoutes(r)

	api := r.Group("/api")
	CatalogController.RegisterRoutes(api)
	adminCtrl.RegisterRoutes(api, adminAuth)

	r.GET("/healthz", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	log.Printf("listening on :%s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatal(err)
	}
}
