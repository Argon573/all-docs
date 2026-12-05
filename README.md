# DocCatalog

Шаблон каталога документов: **Go (Gin + Ent + Postgres)** + **React (Vite)**.

Бренд, домен и секреты задаются через env — в репозитории нет боевых паролей, загруженных файлов и дампов БД.

## Скриншоты

| Главная | Страница документа |
|:-------:|:------------------:|
| ![Главная](artifacts/screenshots/01-home.png) | ![Документ](artifacts/screenshots/02-document.png) |

| Вход в админку | Админ-панель |
|:--------------:|:------------:|
| ![Auth](artifacts/screenshots/03-admin-auth.png) | ![Admin](artifacts/screenshots/04-admin-panel.png) |

Файлы: `artifacts/screenshots/*.png` (исходники макетов — `artifacts/screenshots/mocks/`).

---

## Артефакты

| Путь | Назначение |
|------|------------|
| `artifacts/screenshots/` | UI-скрины для README |
| `artifacts/nginx.conf.example` | Nginx (SPA + proxy `/api`) |
| `artifacts/doccatalog-api.service.example` | systemd unit |
| `artifacts/docker-compose.example.yml` | Postgres для разработки |
| `artifacts/build-release.sh` | Сборка `artifacts/dist/` |
| `.env.example` / `frontend/.env.example` | Env без секретов |
| `backend/migrations/` | SQL-миграции схемы |

```bash
chmod +x artifacts/build-release.sh
./artifacts/build-release.sh
# → artifacts/dist/backend/app
# → artifacts/dist/frontend/
```

---

## Быстрый старт

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
# DATABASE_URL, JWT_SECRET

cp artifacts/docker-compose.example.yml docker-compose.yml
docker compose up -d
psql "$DATABASE_URL" -f backend/migrations/001_production_safe.sql

cd backend && go run ./cmd/api
cd frontend && npm install && npm run dev   # http://localhost:5174
# админка: /admin/auth
```

```bash
cd backend
ADMIN_PASSWORD='your-password' go run ./cmd/api/hash
```

Документы — в `backend/uploads/` или через админку (в git не попадают).

---

## Production

1. `./artifacts/build-release.sh`
2. Backend → `/opt/doccatalog/` (+ `.env`, `uploads/`)
3. Frontend → `/var/www/doccatalog/html/`
4. systemd + nginx из `artifacts/`
5. HTTPS; `APP_ENV=production`, `PUBLIC_BASE_URL=https://example.com`

---

## Не коммитить

`.env*`, `backend/uploads/**`, `*.dump`, `backups/`, `artifacts/dist/`, `node_modules/`, `dist/` — см. `.gitignore`.
