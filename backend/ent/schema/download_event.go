package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
)

// DownloadEvent — факт успешного скачивания (для периодов в админке).
type DownloadEvent struct {
	ent.Schema
}

func (DownloadEvent) Fields() []ent.Field {
	return []ent.Field{
		field.Int("documentID"),
		field.Enum("format").Values("docx", "pdf", "doc"),
		field.String("sessionKey").Optional().Nillable(),
		field.Time("createdAt").Default(time.Now).Immutable(),
	}
}

func (DownloadEvent) Edges() []ent.Edge {
	return []ent.Edge{}
}

func (DownloadEvent) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("createdAt"),
		index.Fields("documentID", "createdAt"),
		index.Fields("sessionKey", "documentID", "format", "createdAt"),
	}
}
