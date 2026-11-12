package files

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"path/filepath"
	"strings"

	"github.com/google/uuid"
)

const MaxUploadBytes = 20 << 20 // 20 MiB

var allowedExt = map[string]string{
	".docx": "docx",
	".doc":  "doc",
	".pdf":  "pdf",
}

// DetectFormat проверяет расширение и сигнатуру файла. Content-Type браузера не доверяем.
func DetectFormat(filename string, r io.Reader) (format string, data []byte, err error) {
	ext := strings.ToLower(filepath.Ext(filename))
	format, ok := allowedExt[ext]
	if !ok {
		return "", nil, errors.New("разрешены только файлы .docx, .doc и .pdf")
	}

	limited := io.LimitReader(r, MaxUploadBytes+1)
	data, err = io.ReadAll(limited)
	if err != nil {
		return "", nil, fmt.Errorf("не удалось прочитать файл: %w", err)
	}
	if len(data) == 0 {
		return "", nil, errors.New("пустой файл")
	}
	if len(data) > MaxUploadBytes {
		return "", nil, fmt.Errorf("файл слишком большой (макс. %d МБ)", MaxUploadBytes>>20)
	}

	switch format {
	case "pdf":
		if !bytes.HasPrefix(data, []byte("%PDF")) {
			return "", nil, errors.New("содержимое не соответствует формату PDF")
		}
	case "docx":
		// DOCX — ZIP (PK)
		if !bytes.HasPrefix(data, []byte("PK")) {
			return "", nil, errors.New("содержимое не соответствует формату DOCX")
		}
	case "doc":
		// OLE Compound File
		ole := []byte{0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1}
		if !bytes.HasPrefix(data, ole) && !bytes.HasPrefix(data, []byte("PK")) {
			return "", nil, errors.New("содержимое не соответствует формату DOC")
		}
	}

	return format, data, nil
}

// SafeStoredName генерирует безопасное имя файла на сервере.
func SafeStoredName(format string) string {
	ext := "." + format
	return uuid.NewString() + ext
}

func ContentTypeFor(format string) string {
	switch format {
	case "pdf":
		return "application/pdf"
	case "docx":
		return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
	case "doc":
		return "application/msword"
	default:
		return "application/octet-stream"
	}
}

func IsDocLike(format string) bool {
	return format == "docx" || format == "doc"
}
