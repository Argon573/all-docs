package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
)

// SearchQuery — реальные поисковые запросы (без IP и ПДн).
type SearchQuery struct {
	ent.Schema
}

func (SearchQuery) Fields() []ent.Field {
	return []ent.Field{
		field.String("query").NotEmpty(),
		field.Int("resultsCount").NonNegative(),
		field.Bool("empty").Default(false),
		field.Time("createdAt").Default(time.Now).Immutable(),
	}
}

func (SearchQuery) Edges() []ent.Edge {
	return []ent.Edge{}
}

func (SearchQuery) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("createdAt"),
		index.Fields("empty", "createdAt"),
		index.Fields("query"),
	}
}
