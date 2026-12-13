# Architecture

## Separation

```
Browser ──> Next.js (UI only)
   │
   └──── HTTP/JSON ────> FastAPI ──> services ──> rag pipeline
                                        │              │
                                   PostgreSQL       Qdrant, Groq
                                   (planned)        (planned)
```

The browser calls the API directly, restricted by CORS. The frontend holds no
secrets: provider keys and database URLs exist only in the backend.

## Modules

### Backend (`backend/app`)

| Path | Responsibility | May depend on |
| --- | --- | --- |
| `main.py` | Build the app: database, storage, middleware, routers | everything below |
| `api/` | HTTP only: parse requests, call a service, shape responses and errors | services, models, core |
| `services/` | Upload validation, file storage, document lifecycle | repositories, db, rag, models, core |
| `repositories/` | Database queries | db, models, rag types |
| `db/` | SQLAlchemy engine and tables | nothing internal |
| `rag/` | Text extraction and chunking; later retrieval and generation | models |
| `models/` | Pydantic schemas and shared enums | nothing internal |
| `core/` | Configuration, logging, errors, middleware | nothing internal |

`rag/` must not import FastAPI or `api/`, so it can be evaluated on its own.

### Frontend (`frontend/src`)

| Path | Responsibility |
| --- | --- |
| `app/` | Routes: dashboard, documents, chat |
| `components/documents/` | Upload, list and delete documents |
| `components/layout/` | Shell, navigation, page header, empty state |
| `components/dashboard/` | Dashboard widgets |
| `components/ui/` | shadcn/ui components |
| `lib/` | API client, public configuration, navigation items |

`lib/api.ts` is the only place that calls the backend. Its types mirror the
Pydantic models and are kept in step by hand for now.

## Document ingestion (built)

```
POST /api/documents
  -> guard: origin and body size
  -> name, extension and MIME type checks
  -> stream to <id>.part with a size limit -> content check (PDF header / UTF-8)
  -> insert row (processing) -> rename to <id>.<ext>
  -> extract page by page -> chunk -> save chunks, mark ready
                             (extraction error: mark failed, keep the reason)
```

Processing happens inside the upload request. A rejected upload leaves no file or
row. A file that passes the checks but cannot be read is kept as `failed`.

### API

| Method and path | Success | Errors |
| --- | --- | --- |
| `POST /api/documents` (multipart field `file`) | 201, document with status `ready` or `failed` | 400, 403, 413, 415, 422 |
| `GET /api/documents?limit=&offset=` | 200, `items`, `total`, `max_upload_bytes` | 422 |
| `GET /api/documents/{id}` | 200, document with `chunk_count` | 404, 422 |
| `DELETE /api/documents/{id}` | 204 | 403, 404, 409, 422 |

Every error is `{"error": {"code": "...", "message": "..."}}`. The one exception
is a disallowed `Host` header, which gets a plain-text 400.

### Database

`documents`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | UUID, primary key | |
| `original_filename` | string(255) | display only, never used as a path |
| `stored_filename` | string(64), unique | `<id>.<ext>`, not returned by the API |
| `file_type` | string(8) | `pdf`, `txt`, `md` |
| `file_size` | big integer | bytes |
| `status` | string(16) | `processing`, `ready`, `failed` |
| `uploaded_at` | timestamp, UTC, indexed | |
| `page_count` | integer, null | PDFs only |
| `pages_without_text` | integer, null | PDFs only, for partly scanned files |
| `error_message` | string(500), null | why extraction failed |

`document_chunks`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | integer, primary key | |
| `document_id` | UUID, foreign key, cascade delete | unique with `chunk_index` |
| `chunk_index` | integer | from 0 |
| `text` | text | |
| `page_start`, `page_end` | integer, null | 1-based PDF pages the chunk touches |
| `char_start`, `char_end` | integer | offsets into the pages joined by a blank line |

### Chunking

Chunks are measured in characters (default 1000, overlap 150) and prefer to end
at a paragraph, line, sentence or space. They may cross page breaks, so each
records its first and last page.

### Upload safety

- Server-generated file names, stored outside the frontend and never served back.
- Extension, MIME type, size and content are all checked on the server.
- Foreign `Origin` headers cannot upload or delete; unknown `Host` headers are refused.
- PDF parsing is serialised because PyMuPDF is not thread-safe.

There is no authentication yet, so run the API on localhost only.

## Planned RAG architecture

Ingestion:

```
upload -> parse -> chunk -> embed -> Qdrant
                      └──> BM25 index
          document and chunk metadata -> PostgreSQL
```

Query:

```
question ─┬─> dense search (Qdrant) ─┐
          └─> keyword search (BM25) ─┴─> RRF fusion -> cross-encoder rerank
                        -> prompt with numbered sources -> Groq
                        -> answer + citations
```

Each stage should sit behind a small interface so it can be swapped or measured
separately. Chunks need to keep document id, page and position from the start,
because citations depend on them.

## Constraints: CPU only, 16 GB RAM

- Use small embedding and reranking models, loaded once and lazily.
- Embed in small batches, outside the request cycle.
- Rerank only a short candidate list.
- Run generation on Groq, not locally.
- Keep Docker optional; Qdrant also has an in-process local mode.
