package schema

import (
	"entgo.io/ent"
	"entgo.io/ent/schema/field"
)

type Admin struct {
	ent.Schema
}

func (Admin) Fields() []ent.Field {
	return []ent.Field{
		field.String("login").Unique().NotEmpty(),
		// password — только bcrypt/argon2 хеш, никогда plaintext.
		field.String("password").NotEmpty().Sensitive(),
	}
}

func (Admin) Edges() []ent.Edge {
	return []ent.Edge{}
}
