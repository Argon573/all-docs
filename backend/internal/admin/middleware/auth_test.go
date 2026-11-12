package middleware_test

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"credits/internal/admin/middleware"
	"credits/pkg/auth"

	"github.com/gin-gonic/gin"
)

func TestAuthMiddlewareRejectsMissingToken(t *testing.T) {
	gin.SetMode(gin.TestMode)
	jwt := auth.NewService("test-secret-key")
	r := gin.New()
	r.GET("/x", middleware.AuthMiddleware(jwt), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/x", nil)
	r.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("got %d", w.Code)
	}
}

func TestAuthMiddlewareAcceptsBearer(t *testing.T) {
	gin.SetMode(gin.TestMode)
	jwt := auth.NewService("test-secret-key")
	token, err := jwt.GenerateJWT(1, "admin")
	if err != nil {
		t.Fatal(err)
	}
	r := gin.New()
	r.GET("/x", middleware.AuthMiddleware(jwt), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/x", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("got %d body=%s", w.Code, w.Body.String())
	}
}
