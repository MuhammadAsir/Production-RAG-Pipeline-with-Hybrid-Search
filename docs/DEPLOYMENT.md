# Deployment

Target: **frontend on Vercel Hobby, API on one small Linux server, sign-in by Supabase Auth**, all on free plans.
Nothing here has been deployed yet. Every step below is written to be checked, and the last section lists what to verify before you share a link.

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| V[Vercel: Next.js]
  B -->|HTTPS + Bearer token| C[Caddy on the server]
  C --> A[FastAPI: one process]
  A --> D[(SQLite + embedded Qdrant + uploads in one volume)]
  A -->|questions + passages| G[Groq API]
  B -->|sign in / sign up| S[Supabase Auth]
  A -. verifies token locally .-> S
```

The API verifies tokens itself (HS256 secret or JWKS). It never calls Supabase per request, so a paused Supabase project stops *new sign-ins* but the public demo and already-issued tokens keep working until they expire.

## Which parts can run on Vercel or Netlify

| Part | Vercel / Netlify? | Why |
| --- | --- | --- |
| **Frontend** (this Next.js app) | **Yes, either.** Netlify supports Next.js 16 and Cache Components with no configuration; `netlify.toml` is included. Set Root Directory / base to `frontend`. | It is a normal Next.js app |
| **Chat history, sign-in** | Yes, through Supabase directly from the browser | Row Level Security protects it |
| **Python API** (extraction, OCR, embeddings, Qdrant, Groq) | **No, not as it is built.** | Vercel Functions allow 500 MB for Python, 2 GB memory on Hobby and 300 s, but they have no persistent disk, and this API keeps SQLite, embedded Qdrant, uploads and the models on disk in one process |

So the API still needs a small always-on server (see below). Running it entirely on Vercel or Netlify would mean replacing the
storage layer (Supabase Postgres with pgvector and storage, plus hosted embedding and reranking services), which changes retrieval quality
and is a separate project, not a setting.

## Free-tier facts (checked 16 December 2026)

Free plans change. Re-check each before relying on it. "Verified" means read on the provider's own page on that date.

| Service | What you get | Limits that matter here | Source |
| --- | --- | --- | --- |
| **Vercel Hobby** | Free Next.js hosting, HTTPS | **Non-commercial, personal use only.** A portfolio is normally fine; selling access or ads is not. Over-limit features pause for 30 days. | vercel.com/docs/plans/hobby, /docs/limits/fair-use-guidelines |
| **Supabase Free** | Auth for up to 50,000 monthly active users, 500 MB database | **Projects pause after 1 week of inactivity**, 2 active projects, no automatic backups. Sign-in fails while paused until you restore it. | supabase.com/pricing |
| **Oracle Cloud Always Free** | ARM (Ampere A1) and tiny AMD VMs, no time limit | See below. **Conflicting information, so check your own console.** | docs.oracle.com/iaas/Content/FreeTier/resourceref.htm |
| **Groq** | Hosted model API | Free-plan rate limits are set per account and change; see the console. Per-user quotas in RAGFlow protect your allowance. | console.groq.com |

### Oracle Always Free: read this before creating anything

- Oracle's reference page describes the A1 allowance as 4 OCPUs and 24 GB of memory in total, and the tiny AMD instances as 1/8 OCPU and 1 GB each. **1 GB is too small** for this app's models.
- Community and press reports from mid-2026 say Oracle **reduced the free A1 allowance to 2 OCPUs and 12 GB, effective 15 June 2026**, and disabled instances above it. The documentation page and these reports disagree. Look at the limits shown in *your* console, and design for **2 OCPUs and 12 GB** to be safe. That is still enough for RAGFlow.
- **Idle reclamation.** Oracle may reclaim an Always Free instance if, over 7 days, CPU use at the 95th percentile stays under 20%. **A quiet demo server meets that condition.** Plan for it: keep backups off the machine, keep the setup repeatable, and expect that you may have to recreate it. Upgrading the account to pay-as-you-go is a way some people avoid this, but it needs a card and risks charges, which conflicts with a zero budget. Decide this yourself.
- A1 capacity is often unavailable ("out of capacity") in popular regions. Creation can take many retries, or another region.
- **Account sign-up needs a payment card for identity checks** in most regions.
- If Oracle does not work out, any Linux machine with about 2 GB of free RAM, persistent disk, and a public address will do, including one you own behind a free tunnel. Avoid hosts with ephemeral disks (the index and uploads would vanish) or tiny memory.

## Resource budget

Measure instead of trusting numbers from a document: run `python -m app.check_deploy` on the real machine. It loads both models, runs them, and prints speed and peak memory.

- Disk: each model is roughly 135 MB; allow a few GB for documents and the index.
- Memory: plan for at least 2 GB free for one backend process (models, embedded Qdrant, in-memory BM25 index that grows with the corpus). The compose file caps the container at 3 GB.
- One backend process only. Embedded Qdrant and SQLite do not allow two writers.

## ARM64 warning (important)

The default model files are **x86-64 exports**: `onnx/model_qint8_avx512_vnni.onnx` (embeddings) and `onnx/model_quint8_avx2.onnx` (reranker). They may run slowly, give slightly different scores, or fail on an ARM64 server. This has **not been tested here**.

1. Run `python -m app.check_deploy` on the server. It reports whether each model loads and ranks a related passage above an unrelated one, in English and Bengali.
2. If a model fails, look at the file list of its Hugging Face repository for a file made for ARM64 or a plain fp32 export, and set `EMBEDDING_MODEL_FILE` and/or `RERANKER_MODEL_FILE`. Changing the file changes the index fingerprint, so documents are indexed again.
3. As a last resort set `RERANKER_ENABLED=false`. Search still works in hybrid order.
4. Re-run the check after every change. Do not publish the link until it prints `ALL CHECKS PASSED`.

## Steps

### 1. Supabase (sign-in and chat history)

0. After creating the project, run the chat-history SQL once: see [CHAT-HISTORY.md](CHAT-HISTORY.md).

1. Create a project. Under **Authentication > Providers**, keep Email enabled. Decide whether to require email confirmation (default on). Under **Authentication > URL Configuration**, add your Vercel URL as the site URL and redirect URL.
2. Copy: project URL, **anon** key, and the **JWT secret** (Project Settings > API). The anon key goes to Vercel. The JWT secret goes **only** to the server.
3. To use asymmetric keys instead, set `AUTH_JWKS_URL=https://<project>.supabase.co/auth/v1/.well-known/jwks.json` and leave the secret empty. Set `AUTH_ISSUER=https://<project>.supabase.co/auth/v1` to also check the issuer.
4. Optional keep-alive: a scheduled request to the project every few days avoids the weekly pause. Check Supabase's current terms before relying on it.

### 2. Server

On a fresh Ubuntu machine:

```bash
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 git
sudo usermod -aG docker $USER   # log out and in again
git clone https://github.com/MuhammadAsir/Production-RAG-Pipeline-with-Hybrid-Search.git /opt/ragflow
cd /opt/ragflow
cp .env.example .env && nano .env
```

Set at least:

```
ENVIRONMENT=production
API_DOMAIN=api.example.com                      # a DNS A record pointing at this server
ALLOWED_HOSTS=api.example.com
CORS_ORIGINS=https://your-app.vercel.app        # exact origin, no trailing slash
GROQ_API_KEY=...
AUTH_JWT_SECRET=...                              # from Supabase
ADMIN_USER_IDS=<your user id after you sign up>  # optional
```

Open ports 80 and 443 in both the cloud firewall (Oracle: the VCN security list) and the machine's firewall (`sudo ufw allow 80,443/tcp`). Do **not** open 8000: the API container is not published.

```bash
docker compose --env-file .env -f infrastructure/docker-compose.prod.yml up -d --build
F=infrastructure/docker-compose.prod.yml
docker compose -f $F exec backend python -m app.download_model
docker compose -f $F exec backend python -m app.download_ocr
docker compose -f $F exec backend python -m app.check_deploy      # must end with ALL CHECKS PASSED
docker compose -f $F exec backend python -m app.seed_demo         # the public sample documents
docker compose -f $F restart backend
```

Caddy gets a Let's Encrypt certificate automatically on first request to the domain. Restart behaviour: both containers use `restart: unless-stopped`, and Docker starts on boot.

### 3. Frontend on Vercel (or Netlify)

Netlify works the same way: connect the repository and set the same three variables; `netlify.toml` sets the base folder.

1. Import the repository, set **Root Directory** to `frontend`.
2. Environment variables (these are public):
   `NEXT_PUBLIC_API_URL=https://api.example.com`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Deploy, then make sure `CORS_ORIGINS` on the server contains the final Vercel URL exactly, and restart the backend.

Never put `GROQ_API_KEY`, `AUTH_JWT_SECRET` or any database URL in Vercel.

### 4. Backups

`infrastructure/backup.sh` stops the API for a few seconds, archives the data volume (database, uploads, vector index; models are skipped and re-downloaded), and starts it again. Run it from cron and **copy the archive off the machine**. Supabase's free plan has no automatic backups, so user accounts are only as safe as your own export.

### 5. Updating

```bash
cd /opt/ragflow && git pull
docker compose --env-file .env -f infrastructure/docker-compose.prod.yml up -d --build
```

Existing databases get new columns automatically at startup. Documents uploaded before authentication existed stay hidden until you run `docker compose -f infrastructure/docker-compose.prod.yml exec backend python -m app.claim_legacy <your user id>`.

## Verify before sharing the link

Tick every box on the live URLs. Do not write "deployed" in the README until they pass.

- [ ] `https://api.example.com/api/health` returns 200 over HTTPS; `/docs` returns 404.
- [ ] `http://api.example.com` redirects to HTTPS.
- [ ] A request to `/api/documents` without a token returns 401.
- [ ] Register, sign in, upload a PDF, wait for **Searchable**, ask a question, open a citation and see the cited page.
- [ ] A second account cannot see the first account's document (list, file, search, chat).
- [ ] Chat history: ask a question, it appears in the sidebar, survives a refresh, and a second account does not see it.
- [ ] `/demo` works when signed out: ask a suggested question, open its citation.
- [ ] Demo limits: after the per-visitor chat limit the API answers 429.
- [ ] `docker compose restart` and a server reboot both leave documents and index intact.
- [ ] `check_deploy` passes; a backup archive can be restored on a spare machine.
- [ ] Browser developer tools show no secret in any request or bundle.
