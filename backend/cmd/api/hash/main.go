// Утилита для генерации bcrypt-хеша пароля администратора.
// Использование:
//
//	ADMIN_PASSWORD='your-password' go run ./cmd/api/hash
//	go run ./cmd/api/hash 'your-password'
//
// Хеш запишите в таблицу admins.password. Сам пароль в репозиторий не коммитьте.
package main

import (
	"fmt"
	"log"
	"os"

	"golang.org/x/crypto/bcrypt"
)

func main() {
	password := os.Getenv("ADMIN_PASSWORD")
	if len(os.Args) > 1 {
		password = os.Args[1]
	}
	if password == "" {
		log.Fatal("укажите пароль: ADMIN_PASSWORD=... go run ./cmd/api/hash  или  go run ./cmd/api/hash 'пароль'")
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		log.Fatal(err)
	}

	fmt.Printf("Хеш для БД (admins.password):\n%s\n", string(hash))
}
