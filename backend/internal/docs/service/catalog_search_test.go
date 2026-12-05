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
		{"договор", "Договор аренды", nil, true},
		{"аренда жилья", "Договор найма квартиры", []string{"аренда жилья"}, true},
		{"договор купли продажи", "Договор купли-продажи", nil, true},
		{"доверенность на авто", "Бланк доверенности", []string{"доверенность на авто"}, true},
		{"", "x", nil, false},
		{"полностьюнесуществующийзапрос123", "Договор", nil, false},
	}
	for _, tc := range cases {
		_, ok := search.Score(tc.q, tc.title, tc.alias)
		if ok != tc.wantOK {
			t.Fatalf("query %q: ok=%v want %v", tc.q, ok, tc.wantOK)
		}
	}
}
