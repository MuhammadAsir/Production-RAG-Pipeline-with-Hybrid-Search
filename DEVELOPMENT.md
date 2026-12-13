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
