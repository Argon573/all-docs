package service_test

import (
	"credits/pkg/search"
	"testing"
)

func TestSearchCasesFromSpec(t *testing.T) {
	cases := []struct {
		q      string
		title  string
		alias  []string
		wantOK bool
	}{
		{"ДКП", "ДКП автомобиля", nil, true},
		{"дкп авто", "Договор купли-продажи авто", []string{"дкп авто"}, true},
		{"договор купли продажи автомобиля", "Договор купли-продажи автомобиля", nil, true},
		{"доверенность на авто", "Бланк доверенности", []string{"доверенность на авто"}, true},
		{"", "x", nil, false},
		{"полностьюнесуществующийзапрос123", "ДКП", nil, false},
	}
	for _, tc := range cases {
		_, ok := search.Score(tc.q, tc.title, tc.alias)
		if ok != tc.wantOK {
			t.Fatalf("query %q: ok=%v want %v", tc.q, ok, tc.wantOK)
		}
	}
}
