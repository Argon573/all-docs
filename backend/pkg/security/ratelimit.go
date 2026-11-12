package security

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

type visitor struct {
	count    int
	windowAt time.Time
}

// RateLimit — простое ограничение по IP в скользящем окне (in-memory).
func RateLimit(max int, window time.Duration) gin.HandlerFunc {
	var mu sync.Mutex
	visitors := map[string]*visitor{}

	go func() {
		t := time.NewTicker(window)
		for range t.C {
			mu.Lock()
			now := time.Now()
			for k, v := range visitors {
				if now.Sub(v.windowAt) > window*2 {
					delete(visitors, k)
				}
			}
			mu.Unlock()
		}
	}()

	return func(c *gin.Context) {
		ip := c.ClientIP()
		now := time.Now()
		mu.Lock()
		v, ok := visitors[ip]
		if !ok || now.Sub(v.windowAt) > window {
			visitors[ip] = &visitor{count: 1, windowAt: now}
			mu.Unlock()
			c.Next()
			return
		}
		v.count++
		if v.count > max {
			mu.Unlock()
			c.JSON(http.StatusTooManyRequests, gin.H{"error": "Слишком много запросов. Попробуйте позже."})
			c.Abort()
			return
		}
		mu.Unlock()
		c.Next()
	}
}
