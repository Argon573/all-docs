package search

import "testing"

func TestNormalize(t *testing.T) {
	got := Normalize("  Договор   аренды—жилья  ")
	want := "договор аренды-жилья"
	if got != want {
		t.Fatalf("Normalize = %q, want %q", got, want)
	}
}

func TestScoreExactTitle(t *testing.T) {
	sc, ok := Score("договор", "договор", nil)
	if !ok || sc != 0 {
		t.Fatalf("exact title score=%d ok=%v", sc, ok)
	}
}

func TestScoreExactAlias(t *testing.T) {
	sc, ok := Score("аренда жилья", "Договор найма", []string{"аренда жилья"})
	if !ok || sc != 1 {
		t.Fatalf("exact alias score=%d ok=%v", sc, ok)
	}
}

func TestScoreFuzzyTypo(t *testing.T) {
	sc, ok := Score("доверенность", "доверенность", nil)
	if !ok || sc != 0 {
		t.Fatalf("exact: %d %v", sc, ok)
	}
	_, ok = Score("доверенност", "Доверенность на автомобиль", nil)
	if !ok {
		t.Fatalf("expected fuzzy match for typo")
	}
}

func TestScoreNoMatch(t *testing.T) {
	_, ok := Score("xyzabc", "Договор аренды", nil)
	if ok {
		t.Fatal("expected no match")
	}
}
