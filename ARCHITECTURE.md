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
| `main.py` | Build the app: logging, middleware, routers | everything below |
| `api/` | HTTP only: validate input, call a service, return a model | services, models, core |
| `services/` | Application logic | models, core, rag |
| `rag/` | Retrieval and generation (empty for now) | core, models |
| `models/` | Pydantic schemas | nothing internal |
| `core/` | Configuration, logging, middleware | nothing internal |

`rag/` must not import FastAPI or `api/`, so it can be evaluated on its own.

### Frontend (`frontend/src`)

| Path | Responsibility |
| --- | --- |
| `app/` | Routes: dashboard, documents, chat |
| `components/layout/` | Shell, navigation, page header, empty state |
| `components/dashboard/` | Dashboard widgets |
| `components/ui/` | shadcn/ui components |
| `lib/` | API client, public configuration, navigation items |

`lib/api.ts` is the only place that calls the backend. Its types mirror the
Pydantic models and are kept in step by hand for now.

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
