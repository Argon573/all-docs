-- Безопасная миграция к production-схеме каталога документов.
-- Сохраняет documents / categories / alias / admins.
-- Применение:
--   PGPASSWORD=... psql -h HOST -p PORT -U USER -d DB -f migrations/001_production_safe.sql
-- Затем запустите API (ent Schema.Create без DropColumn).

BEGIN;

ALTER TABLE categories ADD COLUMN IF NOT EXISTS description character varying;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS published boolean DEFAULT true;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS sort_order bigint DEFAULT 0;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE categories ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
UPDATE categories SET published = COALESCE(published, true);
UPDATE categories SET sort_order = COALESCE(sort_order, 0);
UPDATE categories SET created_at = COALESCE(created_at, now());
UPDATE categories SET updated_at = COALESCE(updated_at, now());
ALTER TABLE categories ALTER COLUMN published SET DEFAULT true;
ALTER TABLE categories ALTER COLUMN published SET NOT NULL;
ALTER TABLE categories ALTER COLUMN sort_order SET DEFAULT 0;
ALTER TABLE categories ALTER COLUMN sort_order SET NOT NULL;
ALTER TABLE categories ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE categories ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE categories ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE categories ALTER COLUMN updated_at SET NOT NULL;

ALTER TABLE documents ADD COLUMN IF NOT EXISTS short_description character varying;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS instruction character varying;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS tip character varying;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS seo_title character varying;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS meta_description character varying;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS h1 character varying;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_docx character varying;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_pdf character varying;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS published boolean DEFAULT true;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS views_count bigint DEFAULT 0;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS downloads_docx bigint DEFAULT 0;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS downloads_pdf bigint DEFAULT 0;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS related_ids jsonb DEFAULT '[]'::jsonb;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE documents ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

UPDATE documents SET published = COALESCE(published, true);
UPDATE documents SET views_count = COALESCE(views_count, 0);
UPDATE documents SET downloads_docx = COALESCE(downloads_docx, 0);
UPDATE documents SET downloads_pdf = COALESCE(downloads_pdf, 0);
UPDATE documents SET related_ids = COALESCE(related_ids, '[]'::jsonb);
UPDATE documents SET created_at = COALESCE(created_at, now());
UPDATE documents SET updated_at = COALESCE(updated_at, now());
UPDATE documents SET file_docx = route WHERE file_docx IS NULL AND file_pdf IS NULL AND lower(route) NOT LIKE '%.pdf';
UPDATE documents SET file_pdf = route WHERE file_docx IS NULL AND file_pdf IS NULL AND lower(route) LIKE '%.pdf';

ALTER TABLE documents ALTER COLUMN published SET DEFAULT true;
ALTER TABLE documents ALTER COLUMN published SET NOT NULL;
ALTER TABLE documents ALTER COLUMN views_count SET DEFAULT 0;
ALTER TABLE documents ALTER COLUMN views_count SET NOT NULL;
ALTER TABLE documents ALTER COLUMN downloads_docx SET DEFAULT 0;
ALTER TABLE documents ALTER COLUMN downloads_docx SET NOT NULL;
ALTER TABLE documents ALTER COLUMN downloads_pdf SET DEFAULT 0;
ALTER TABLE documents ALTER COLUMN downloads_pdf SET NOT NULL;
ALTER TABLE documents ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE documents ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE documents ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE documents ALTER COLUMN updated_at SET NOT NULL;

COMMIT;
