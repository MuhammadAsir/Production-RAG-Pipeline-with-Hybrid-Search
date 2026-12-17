# Security design

RAGFlow is meant to be public, so the backend assumes every request is hostile.

## Identity

- Users sign in with Supabase Auth. The browser receives a signed JWT and sends it as `Authorization: Bearer`.
- The API verifies the signature, expiry, audience (and issuer if set) on **every** request. HS256 is accepted only with the shared secret, RS256/ES256 only with keys from the JWKS URL; `alg: none` and algorithm confusion are rejected (tested).
- The user id is the verified `sub` claim. It is never read from a body, query, header or path.
- Admin rights come only from `ADMIN_USER_IDS`, never from a token claim.
- The demo workspace's reserved owner id cannot be claimed: tokens carrying it are rejected.
- The production setting refuses to start without an auth secret or JWKS URL (fail closed).

## Authorization

- Every document row has an `owner_id`. Services filter by it, and a document that belongs to someone else answers exactly like one that does not exist (404), so ids cannot be probed.
- Search and chat build the document set **on the server** from the caller's own documents. Client-supplied ids can only narrow it. An empty set returns nothing and never falls back to "all documents" (this was a leak in the audited code and has regression tests).
- The original-file endpoint is owner-only and serves PDFs as `application/pdf`, text and Markdown as `text/plain`, with `nosniff`, a sandboxing CSP and `no-store`.
- All routers except health and the demo are attached to the router with the auth dependency, and a test walks the OpenAPI schema to prove none is open.
- `POST /api/index/rebuild` (re-embeds everyone's data) is admin-only; index status counts only your documents.

## Demo workspace

- Public, read-only, scoped to the reserved demo owner. There is no upload or delete route under `/api/demo`.
- Limits: per-address request rate, per-address daily search/chat caps, and one daily Groq budget shared by all visitors.
- Behind a proxy the address comes from `X-Forwarded-For`. Uvicorn only trusts it from the proxy (`--forwarded-allow-ips`); the compose file keeps the API unreachable except through Caddy.

## Chat history

Chats are stored in Supabase and read by the browser directly, so Row Level Security is the only barrier. The policies and a
real-PostgreSQL test are described in [CHAT-HISTORY.md](CHAT-HISTORY.md). Saved turns include the cited passage text, which is
document content: treat the Supabase project as holding private data.

## Abuse limits

Per signed-in user: requests per minute, daily upload, search and chat quotas, and a document cap. Quotas live in the database and survive restarts; the per-minute limiter is in memory and resets on restart (one process).

## Data handling

- Secrets exist only on the server (`.env`, never committed). The frontend holds the public Supabase anon key and API URL, nothing else.
- Errors return a stable code and message, never a stack trace. Request logs record method, path and status, not questions, document text or tokens.
- Uploads are validated (type, size, page and text limits) before processing and stored under generated names.
- Documents are untrusted input to the language model. Answers are rendered as plain text. The model writes only source numbers; filenames and pages come from the passages that were actually retrieved, and an answer that cites none is reported as not found.
- Questions and the best passages are sent to Groq. Do not use hosted chat for confidential documents. Account emails and password hashes are held by Supabase.

## Not covered (be honest with reviewers)

- No automated dependency or container scanning is set up.
- Tokens stay valid until they expire (Supabase default one hour); there is no server-side revocation.
- The per-minute limiter and the demo's rate limiter are per process and in memory.
- No malware scanning of uploads, and no per-user storage quota beyond the document count and the per-file size limit.
- There is no account deletion or data export flow yet.
- Failed-login throttling is Supabase's, not ours.
- The security tests run against the application in-process (`backend/tests/test_auth.py`, `test_demo.py`) plus a manual real-HTTP check; there is no independent penetration test.
