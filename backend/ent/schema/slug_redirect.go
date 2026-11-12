package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
)

// SlugRedirect — 301 со старого slug на актуальный документ.
type SlugRedirect struct {
	ent.Schema
}

func (SlugRedirect) Fields() []ent.Field {
	return []ent.Field{
		field.String("oldSlug").Unique().NotEmpty(),
		field.Int("documentID"),
		field.Time("createdAt").Default(time.Now).Immutable(),
	}
}

func (SlugRedirect) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("document", Documents.Type).
			Ref("slugRedirects").
			Field("documentID").
			Unique().
			Required(),
	}
}

func (SlugRedirect) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("oldSlug"),
	}
}
