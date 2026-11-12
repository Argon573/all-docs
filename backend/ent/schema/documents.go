package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
)

// Documents — схема документа каталога.
type Documents struct {
	ent.Schema
}

func (Documents) Fields() []ent.Field {
	return []ent.Field{
		field.String("document").Unique().NotEmpty(),
		// route — уникальный slug для URL и обратной совместимости скачивания.
		field.String("route").Unique().NotEmpty(),
		field.String("categoryTag"),
		field.String("about").Optional().Nillable(),
		field.String("shortDescription").Optional().Nillable(),
		field.String("instruction").Optional().Nillable(),
		field.String("tip").Optional().Nillable(),
		field.String("seoTitle").Optional().Nillable(),
		field.String("metaDescription").Optional().Nillable(),
		field.String("h1").Optional().Nillable(),
		// Имена файлов на диске (безопасные, серверные).
		field.String("fileDocx").Optional().Nillable(),
		field.String("filePdf").Optional().Nillable(),
		field.Bool("published").Default(true),
		field.Int("viewsCount").Default(0).NonNegative(),
		field.Int("downloadsDocx").Default(0).NonNegative(),
		field.Int("downloadsPdf").Default(0).NonNegative(),
		// relatedIDs — вручную назначенные связанные документы (JSON-массив int).
		field.JSON("relatedIDs", []int{}).Optional(),
		field.Time("createdAt").Default(time.Now).Immutable(),
		field.Time("updatedAt").Default(time.Now).UpdateDefault(time.Now),
	}
}

func (Documents) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("category", Category.Type).
			Ref("documents").
			Field("categoryTag").
			Unique().
			Required(),
		edge.To("aliases", Alias.Type),
		edge.To("slugRedirects", SlugRedirect.Type),
	}
}

func (Documents) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("published"),
		index.Fields("categoryTag", "published"),
	}
}
