# Environment variables

Backend variables go in `.env` at the repository root (copy `.env.example`). Real environment variables win over the file. Frontend variables go in `frontend/.env.local` locally, or in Vercel's project settings.

## Backend

The defaults below are the **production** limits. Outside `ENVIRONMENT=production` (local development), any limit you have not set yourself is raised to a generous value so testing is not interrupted; set it explicitly to test the real limit.

| Variable | Default | Notes |
| --- | --- | --- |
| `ENVIRONMENT` | `development` | `production` hides API docs and requires auth settings |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1` | Host names the API answers to. `localhost` and `127.0.0.1` are always accepted so health checks work |
| `CORS_ORIGINS` | local frontend | Exact frontend origins, comma-separated |
| `AUTH_JWT_SECRET` | empty | Supabase JWT secret (HS256). **Server only** |
| `AUTH_JWKS_URL` | empty | Supabase JWKS URL for RS256/ES256 |
| `AUTH_AUDIENCE` | `authenticated` | |
| `AUTH_ISSUER` | empty | If set, tokens must match |
| `ADMIN_USER_IDS` | empty | Users allowed to rebuild the index |
| `RATE_LIMIT_PER_MINUTE` | 60 | Per user |
| `UPLOAD_DAILY_QUOTA` / `SEARCH_DAILY_QUOTA` / `CHAT_DAILY_QUOTA` | 20 / 200 / 30 | Per user per UTC day |
| `MAX_DOCUMENTS_PER_USER` | 25 | |
| `DEMO_ENABLED` | true | Turns `/api/demo/*` on or off |
| `DEMO_RATE_LIMIT_PER_MINUTE` | 60 | Per visitor address |
| `DEMO_CHAT_DAILY_PER_IP` / `DEMO_SEARCH_DAILY_PER_IP` | 10 / 60 | |
| `DEMO_CHAT_DAILY_BUDGET` | 300 | All visitors together |
| `DEMO_DIR` | `backend/demo_docs` | Folder with `manifest.json` |
| `GROQ_API_KEY`, `LLM_MODEL` | empty, `openai/gpt-oss-120b` | Chat |
| `DATA_DIR`, `DATABASE_URL` | `backend/data`, SQLite | |
| `MAX_UPLOAD_MB`, `MAX_PDF_PAGES`, `CHUNK_SIZE`, `CHUNK_OVERLAP` | 10, 1000, 1000, 150 | |
| `EMBEDDING_PROFILE`, `EMBEDDING_MODEL_FILE` | `e5-small-int8`, empty | Override the ONNX file on other CPUs |
| `RERANKER_ENABLED`, `RERANKER_MODEL_FILE`, `RERANK_CANDIDATES` | true, empty, 20 | |
| `QDRANT_URL`, `QDRANT_API_KEY` | empty | Empty means embedded Qdrant |
| `API_DOMAIN` | | Used by Caddy in the compose file |

## Frontend (all public)

| Variable | Notes |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | The API's HTTPS address |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public by design; never use the service-role key here |
