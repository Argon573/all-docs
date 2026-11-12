package main

import (
	"database/sql"
	"log"
	"os"
	"path/filepath"
)

func runSafeSQLMigration(db *sql.DB) {
	candidates := []string{
		"migrations/001_production_safe.sql",
		filepath.Join("backend", "migrations", "001_production_safe.sql"),
	}
	var data []byte
	var err error
	for _, p := range candidates {
		data, err = os.ReadFile(p)
		if err == nil {
			break
		}
	}
	if err != nil {
		log.Printf("safe SQL migration file not found, relying on backfill helpers only: %v", err)
		return
	}
	if _, err := db.Exec(string(data)); err != nil {
		log.Printf("safe SQL migration warning (may already be applied): %v", err)
	} else {
		log.Println("safe SQL migration applied")
	}
}
