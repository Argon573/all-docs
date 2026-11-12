package files

import (
	"bytes"
	"strings"
	"testing"
)

func TestRejectExecutableExt(t *testing.T) {
	_, _, err := DetectFormat("malware.exe", strings.NewReader("MZ"))
	if err == nil {
		t.Fatal("expected rejection for exe")
	}
}

func TestAcceptPDFSignature(t *testing.T) {
	format, data, err := DetectFormat("a.pdf", bytes.NewReader([]byte("%PDF-1.4\n%demo")))
	if err != nil {
		t.Fatal(err)
	}
	if format != "pdf" || !bytes.HasPrefix(data, []byte("%PDF")) {
		t.Fatalf("unexpected %s %v", format, data)
	}
}

func TestRejectFakePDF(t *testing.T) {
	_, _, err := DetectFormat("a.pdf", bytes.NewReader([]byte("not a pdf")))
	if err == nil {
		t.Fatal("expected rejection")
	}
}

func TestAcceptDOCXZip(t *testing.T) {
	format, _, err := DetectFormat("a.docx", bytes.NewReader([]byte("PK\x03\x04fake")))
	if err != nil {
		t.Fatal(err)
	}
	if format != "docx" {
		t.Fatalf("got %s", format)
	}
}

func TestRejectHTML(t *testing.T) {
	_, _, err := DetectFormat("x.html", strings.NewReader("<html>"))
	if err == nil {
		t.Fatal("expected rejection")
	}
}
