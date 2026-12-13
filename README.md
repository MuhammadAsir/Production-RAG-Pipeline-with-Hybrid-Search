# RAGFlow

A document intelligence platform: upload documents, ask questions, and get
context-grounded answers with citations. The long-term goal is a modular RAG
system with measurable retrieval quality.

**Status: Phase 2 (document ingestion).** You can upload, list and delete PDF,
TXT and Markdown documents; their text is extracted and split into chunks.
Search and chat are not built yet.

## Technology stack

| Layer | Now | Planned |
| --- | --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Lucide | |
| Backend | Python 3.13, FastAPI, Pydantic, Uvicorn | |
| Ingestion | PyMuPDF, custom chunker | |
| Retrieval | | Sentence Transformers, Qdrant, BM25, RRF, cross-encoder reranking |
| Data | SQLAlchemy with SQLite, files on local disk | PostgreSQL |
| Generation | | Groq API |

## Project structure

```
frontend/         Next.js web app
backend/          FastAPI service
infrastructure/   Docker Compose for optional local services
docs/             Roadmap and further notes
.env.example      Backend and Compose settings template
```

## Local setup

Requires Node.js 20.9+ and Python 3.13. Commands are for PowerShell, from the
repository root.

```powershell
# Backend
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
cd ..

# Frontend
cd frontend
npm install
cd ..
```

No `.env` file is needed. Uploaded files and the SQLite database are created in
`backend/data/`, which Git ignores. After pulling new code, run the two install
commands again.

PDF text extraction uses [PyMuPDF](https://pymupdf.readthedocs.io/), which is
licensed under AGPL-3.0 or a commercial licence. Check that this suits you before
distributing or hosting the app.

## Run

Use two terminals.

```powershell
# Terminal 1: API on http://127.0.0.1:8000 (docs at /docs)
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

```powershell
# Terminal 2: web app on http://localhost:3000
cd frontend
npm run dev
```

The dashboard's "Backend status" card should show **Online**. Upload files on
the Documents page.

More: [ARCHITECTURE.md](ARCHITECTURE.md), [DEVELOPMENT.md](DEVELOPMENT.md),
[docs/roadmap.md](docs/roadmap.md).
