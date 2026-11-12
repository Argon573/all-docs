-- Безопасный бэкап-скрипт заполнения новых колонок после ent Schema.Create.
-- Не удаляет данные. Применять после первого запуска с новой схемой или вручную.

BEGIN;

-- Разнести существующий route по форматам (route остаётся как уникальный ключ файла/slug).
UPDATE documents
SET file_docx = route
WHERE file_docx IS NULL
  AND file_pdf IS NULL
  AND lower(route) NOT LIKE '%.pdf';

UPDATE documents
SET file_pdf = route
WHERE file_docx IS NULL
  AND file_pdf IS NULL
  AND lower(route) LIKE '%.pdf';

-- Категории: убедиться что published = true для существующих.
UPDATE categories SET published = true WHERE published IS NULL;
UPDATE documents SET published = true WHERE published IS NULL;

COMMIT;
