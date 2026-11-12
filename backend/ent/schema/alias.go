package schema

import (
	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
)

type Alias struct {
	ent.Schema
}

func (Alias) Fields() []ent.Field {
	return []ent.Field{
		field.Int("documentID"),
		field.String("alias").NotEmpty(),
	}
}

func (Alias) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("document", Documents.Type).
			Ref("aliases").
			Field("documentID").
			Unique().
			Required(),
	}
}

func (Alias) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("alias"),
		index.Fields("documentID", "alias").Unique(),
	}
}
