# ВсеБланки

Каталог шаблонов документов РФ: Go (Gin + Ent + Postgres) + React (Vite).

## Секреты

Реальные пароли и ключи **не хранятся в репозитории**.

1. Скопируйте примеры окружения:
   ```bash
   cp .env.example .env
   cp frontend/.env.example frontend/.env
   ```
2. Заполните `.env` (БД, `JWT_SECRET`, origins, домен).
3. Для production-фронта: `cp frontend/.env.example frontend/.env.production` и при необходимости поправьте `VITE_API_ADDRESS`.

Создание хеша пароля админа (пароль только в ENV/аргументе, не в коде):

```bash
cd backend
ADMIN_PASSWORD='ваш-пароль' go run ./cmd/api/hash
# SQL: UPDATE admins SET password = '<хеш>' WHERE login = '...';
```

## Локальный запуск

### Postgres

```bash
pg_dump -h localhost -U docs -d docs -F c -f backups/docs.dump   # свой backup, папка backups в .gitignore
psql "$DATABASE_URL" -f backend/migrations/001_production_safe.sql
```

Скопируйте файлы документов в `backend/uploads/` (каталог в git не коммитится) или загрузите через админку.

### Backend

```bash
cd backend
# .env в корне репозитория или в backend/ подхватится автоматически
go run ./cmd/api
```

### Frontend

```bash
cd frontend
cp .env.example .env   # VITE_API_ADDRESS=/api при vite proxy
npm install
npm run dev            # http://localhost:5174
```

Админка: `/admin/auth`.

## Production

- `APP_ENV=production`, сильный `JWT_SECRET`, HTTPS
- Reverse-proxy: `/` → static `dist`, `/api`, `/sitemap.xml`, `/robots.txt` → backend
- Backup БД + `backend/uploads`
- `PUBLIC_BASE_URL` = канонический HTTPS-домен
- `VITE_YANDEX_METRIKA_ID` — только при необходимости, через env при сборке

## Тесты и сборка

```bash
cd backend && go test ./...
cd frontend && npm run build
```

## Что не коммитить

См. корневой `.gitignore`: `.env*`, бинарники, `uploads/**`, dumps, `node_modules`, `dist`.
