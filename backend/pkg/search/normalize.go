package search

import (
	"strings"
	"unicode"
)

var typographicReplacer = strings.NewReplacer(
	"\u00A0", " ", // nbsp
	"\u2013", "-", // en dash
	"\u2014", "-", // em dash
	"\u2212", "-", // minus
	"\u2018", "'",
	"\u2019", "'",
	"\u201C", "\"",
	"\u201D", "\"",
	"\u00AB", "\"",
	"\u00BB", "\"",
	"ё", "е",
	"Ё", "Е",
)

// Normalize приводит строку к виду, удобному для сравнения (кириллица сохраняется).
func Normalize(s string) string {
	s = strings.TrimSpace(s)
	s = typographicReplacer.Replace(s)
	s = strings.ToLower(s)

	var b strings.Builder
	b.Grow(len(s))
	prevSpace := false
	for _, r := range s {
		if unicode.IsSpace(r) {
			if !prevSpace {
				b.WriteByte(' ')
				prevSpace = true
			}
			continue
		}
		prevSpace = false
		b.WriteRune(r)
	}
	return strings.TrimSpace(b.String())
}

// SignificantWords — слова длиннее 1 символа (короткие аббревиатуры вроде «ДКП» сохраняются).
func SignificantWords(normalized string) []string {
	parts := strings.Fields(normalized)
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if p == "" {
			continue
		}
		out = append(out, p)
	}
	return out
}
