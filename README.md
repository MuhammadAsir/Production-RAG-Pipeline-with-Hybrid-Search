# RAGFlow

A document intelligence platform: upload documents, ask questions, and get
context-grounded answers with citations. The long-term goal is a modular RAG
system with measurable retrieval quality.

**Status: Phase 4 (hybrid search).** You can upload PDF, TXT and Markdown
documents and search them by meaning and by exact words, in Bangla or English. Everything
runs on the CPU, on your machine. Chat is not built yet.

## Technology stack

| Layer | Now | Planned |
| --- | --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Lucide | |
| Backend | Python 3.13, FastAPI, Pydantic, Uvicorn | |
| Ingestion | PyMuPDF, custom chunker | |
| Retrieval | multilingual-e5-small (FastEmbed, ONNX), Qdrant, BM25, RRF | Cross-encoder reranking |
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
.\.venv\Scripts\python.exe -m app.download_model   # once, needs internet
cd ..

# Frontend
cd frontend
npm install
cd ..
```

No `.env` file is needed. Uploaded files, the SQLite database, the model (about
135 MB) and the search index are created in `backend/data/`, which Git ignores.
After pulling new code, run the install commands again. The model download is the
only step that needs internet; without the model, uploads still work and wait to
be indexed.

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
the Documents page, wait until they show **Searchable**, then use the Search
page. Documents uploaded before Phase 3 are indexed automatically.

## Search limitations

- The similarity score is not a percentage of correctness. It usually falls
  between 0.7 and 1.0; compare scores only within one search.
- Combining the two rankings helps find codes, names and numbers, but for
  reworded questions the best passage is often not listed first.
- Keyword matching is exact: it does not link word forms such as "refund" and
  "refunds", or ছুটি and ছুটির. Matching by meaning covers much of that.
- Bangla typed in English letters ("Banglish") works poorly.
- Scanned PDFs and legacy Bijoy/SutonnyMJ fonts are not supported.
- Bangla text extracted from PDFs can contain broken words. Some PDFs, for
  example ones made with XeLaTeX, also have misplaced vowel signs and missing
  spaces, and search works poorly on them. One proven repair is applied to the
  copy used for search; the stored text is never changed.

More: [ARCHITECTURE.md](ARCHITECTURE.md), [DEVELOPMENT.md](DEVELOPMENT.md),
[docs/roadmap.md](docs/roadmap.md).
