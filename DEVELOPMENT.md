# Development

Setup and run commands are in [README.md](README.md).

## Tools

- Node.js 20.9 or newer, npm
- Python 3.13
- Git
- Docker Desktop (optional, later phases)

## Dependencies

- Backend: exact pins in `backend/requirements.txt` (runtime) and
  `requirements-dev.txt` (tests). Always install into `backend/.venv`.
- Frontend: `frontend/package-lock.json` is committed. Use `npm ci` for a clean,
  reproducible install.
- Add UI components with `npx shadcn@latest add <name>`.

## Checks

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest

cd ..\frontend
npm run typecheck
npm run lint
npm run build
```

## Ingestion settings

Set in `.env`; defaults are shown in `.env.example`.

| Variable | Default | Meaning |
| --- | --- | --- |
| `MAX_UPLOAD_MB` | 10 | Largest file accepted (1 to 100) |
| `MAX_PDF_PAGES` | 1000 | Longer PDFs are marked failed |
| `CHUNK_SIZE` | 1000 | Characters per chunk |
| `CHUNK_OVERLAP` | 150 | Must be less than half the chunk size |
| `DATA_DIR` | `backend/data` | Uploads and the SQLite file |
| `DATABASE_URL` | SQLite in `DATA_DIR` | Any SQLAlchemy URL |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1` | Host names the API answers to |

Chunk settings apply to new uploads only.

### Database notes

Missing tables are created at startup. There are no migrations yet, so after a
table definition changes, stop the backend and delete `backend/data/` (this also
deletes your uploads). Add Alembic before keeping data you care about.

For PostgreSQL, install a driver (`pip install "psycopg[binary]"`) and set
`DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/ragflow`. This
path has not been tested.

Run a single backend process: startup treats unfinished work as interrupted.

## Configuration

Copy `.env.example` to `.env` in the repository root to override backend
defaults. Real environment variables take priority over the file.

To point the frontend at another API address, copy `frontend/.env.example` to
`frontend/.env.local`. `NEXT_PUBLIC_*` values are visible to anyone using the
site, so never put a secret there.

## Optional services

Set `POSTGRES_PASSWORD` in `.env`, then from the repository root:

```powershell
docker compose --env-file .env -f infrastructure/docker-compose.yml up -d
docker compose --env-file .env -f infrastructure/docker-compose.yml down
```

Docker Desktop on Windows uses a few GB of RAM; stop it when you are not using it.
The Qdrant service has no API key and listens on localhost only.

## Next.js note

This project uses Next.js 16 with Cache Components enabled, which differs from
older versions. The matching docs are in `frontend/node_modules/next/dist/docs/`.
