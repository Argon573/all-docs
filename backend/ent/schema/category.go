package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/dialect/entsql"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
)

// Category — схема категории.
type Category struct {
	ent.Schema
}

func (Category) Fields() []ent.Field {
	return []ent.Field{
		field.String("id").
			NotEmpty().
			Comment("Строковый идентификатор/тег категории"),
		field.String("category").Unique().NotEmpty(),
		field.String("route").Unique().NotEmpty(),
		field.String("description").Optional().Nillable(),
		field.Bool("published").Default(true),
		field.Int("sortOrder").Default(0),
		field.Time("createdAt").Default(time.Now).Immutable(),
		field.Time("updatedAt").Default(time.Now).UpdateDefault(time.Now),
	}
}

func (Category) Edges() []ent.Edge {
	return []ent.Edge{
		edge.To("documents", Documents.Type).
			Annotations(entsql.OnDelete(entsql.Restrict)),
	}
}
