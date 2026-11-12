package search

import (
	"strings"
	"unicode/utf8"
)

// Score ранжирует совпадение запроса с названием и алиасами.
// Чем меньше score — тем лучше (0 = идеально).
func Score(query string, title string, aliases []string) (score int, matched bool) {
	q := Normalize(query)
	if q == "" {
		return 999, false
	}
	t := Normalize(title)

	if t == q {
		return 0, true
	}
	for _, a := range aliases {
		if Normalize(a) == q {
			return 1, true
		}
	}
	if strings.HasPrefix(t, q) {
		return 2, true
	}
	for _, a := range aliases {
		if strings.HasPrefix(Normalize(a), q) {
			return 3, true
		}
	}

	words := SignificantWords(q)
	if len(words) > 0 {
		allInTitle := true
		for _, w := range words {
			if !strings.Contains(t, w) {
				allInTitle = false
				break
			}
		}
		if allInTitle {
			return 4, true
		}
		for _, a := range aliases {
			an := Normalize(a)
			all := true
			for _, w := range words {
				if !strings.Contains(an, w) {
					all = false
					break
				}
			}
			if all {
				return 5, true
			}
		}
	}

	if strings.Contains(t, q) {
		return 6, true
	}
	for _, a := range aliases {
		if strings.Contains(Normalize(a), q) {
			return 7, true
		}
	}

	// Fuzzy только для запросов ≥ 4 символов.
	if utf8.RuneCountInString(q) >= 4 {
		if dist := levenshtein(q, t); dist <= maxDist(q) {
			return 20 + dist, true
		}
		for _, a := range aliases {
			an := Normalize(a)
			if dist := levenshtein(q, an); dist <= maxDist(q) {
				return 30 + dist, true
			}
			// Сравнение с отдельными словами алиаса/названия.
			for _, part := range strings.Fields(an + " " + t) {
				if utf8.RuneCountInString(part) < 4 {
					continue
				}
				if dist := levenshtein(q, part); dist <= maxDist(q) {
					return 40 + dist, true
				}
			}
		}
	}

	return 999, false
}

func maxDist(q string) int {
	n := utf8.RuneCountInString(q)
	switch {
	case n <= 4:
		return 1
	case n <= 8:
		return 2
	default:
		return 3
	}
}

func levenshtein(a, b string) int {
	ar := []rune(a)
	br := []rune(b)
	la, lb := len(ar), len(br)
	if la == 0 {
		return lb
	}
	if lb == 0 {
		return la
	}
	// Ограничение кандидатов: слишком разные длины — сразу отказ.
	if abs(la-lb) > 3 {
		return 99
	}
	prev := make([]int, lb+1)
	cur := make([]int, lb+1)
	for j := 0; j <= lb; j++ {
		prev[j] = j
	}
	for i := 1; i <= la; i++ {
		cur[0] = i
		for j := 1; j <= lb; j++ {
			cost := 0
			if ar[i-1] != br[j-1] {
				cost = 1
			}
			del := prev[j] + 1
			ins := cur[j-1] + 1
			sub := prev[j-1] + cost
			cur[j] = min(del, ins, sub)
		}
		prev, cur = cur, prev
	}
	return prev[lb]
}

func abs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}
