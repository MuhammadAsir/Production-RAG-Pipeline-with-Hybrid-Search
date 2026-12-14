# RAGFlow

A document intelligence platform: upload documents, ask questions, and get
context-grounded answers with citations. The long-term goal is a modular RAG
system with measurable retrieval quality.

**Status: Phase 6 (answers with citations).** You can upload PDF, TXT and
Markdown documents, search them by meaning and by exact words in Bangla or
English, and ask questions on the Chat page. Search runs on the CPU, on your
machine. Chat answers are written by a model hosted by Groq.

## Technology stack

| Layer | Now | Planned |
| --- | --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Lucide | |
| Backend | Python 3.13, FastAPI, Pydantic, Uvicorn | |
| Ingestion | PyMuPDF, custom chunker | |
| Retrieval | multilingual-e5-small (FastEmbed, ONNX), Qdrant, BM25, RRF, mMARCO cross-encoder reranking | |
| Data | SQLAlchemy with SQLite, files on local disk | PostgreSQL |
| Generation | Groq API (`openai/gpt-oss-120b`), free plan | |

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

Only chat needs a `.env` file (see [Chat](#chat)). Uploaded files, the SQLite database, the two models
(about 135 MB each) and the search index are created in `backend/data/`, which
Git ignores. After pulling new code, run the install commands again. The model
download is the only step that needs internet. Without the embedding model,
uploads still work and wait to be indexed; without the reranker, search works in
hybrid order.

The reranker,
[mmarco-mMiniLMv2-L12](https://huggingface.co/cross-encoder/mmarco-mMiniLMv2-L12-H384-v1),
is published under Apache-2.0, but it was trained on MS MARCO data, which
Microsoft released for non-commercial research. Check that this suits you before
any commercial use, or set `RERANKER_ENABLED=false`.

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

## OCR for damaged Bengali PDFs (optional)

Some PDFs, often made with XeLaTeX, look right in a viewer but store Bengali
with letters out of order and no spaces. Such pages are flagged when you upload.
Set OCR up once, from `backend` (about 5 MB, needs internet):

```powershell
.\.venv\Scripts\python.exe -m app.download_ocr
```

Then press **Run OCR** under the document. Only flagged pages are read, in the
background, at about 3 to 6 seconds a page on a 2-core laptop. Everything stays
on your machine. Documents uploaded before this feature must be deleted and
uploaded again to be checked.

- **English words, code and formulas on flagged pages suffer.** In one Bengali
  programming book only 54% of the English words and identifiers survived, and
  formulas became unreadable. Run OCR when the Bengali matters more.
- OCR makes mistakes. On one page checked by hand, 53 of 63 Bengali words were
  exact; before, none were.
- It cannot be undone, except by deleting and uploading the document again.
- Fully scanned PDFs are still not supported.

## Chat

1. Create a free key at <https://console.groq.com/keys>.
2. Copy `.env.example` to `.env` in the repository root and put the key after
   `GROQ_API_KEY=`. Git ignores `.env`. Only the backend reads the key.
3. Restart the backend.

**What leaves your machine:** each question, with the best matching passages and
their filenames, is sent to Groq in the United States. Groq states that it does
not retain this by default, apart from up to 30 days for abuse and reliability
checks, which you can switch off under
[Data Controls](https://console.groq.com/settings/data-controls). Do not use chat
for documents that must stay private.

- Answers use only the retrieved passages. If they do not contain the answer, or
  the model cites none of them, you are told it was not found.
- A citation shows which passage the model used, not that it supports every word.
  Open it and check. Page numbers are the PDF's physical pages.
- Pick one document on the Chat page, or ask across all of them.
- A question that names a page ("page 10", "পৃষ্ঠা ১০", "pages 4-6") is answered
  from that page's text, not by searching. Page numbers are the PDF's physical
  pages, at most 5 per question. Passages can run into the neighbouring page,
  and a very full page may only be read in part; the answer says so.
- On pages read by OCR, chat also sends the complexity expressions (`O(...)`,
  `Θ(...)`, `Ω(...)`) found in the PDF's own text, because OCR garbles them. One is
  sent only with a passage that holds a garbled expression with the same
  variables. Other formulas are not recovered, and the Search page still shows the
  OCR text.
- If you ask about complexity without naming a page and the passages found give
  different ones, a warning lists them. It can also appear when you did name the
  algorithm; check which expression belongs to it.
- The passages just before and after the two best ones are sent too, as far as the
  size limit allows, in place of lower-ranked ones.
- Each question stands alone: follow-ups such as "and for contractors?" do not
  see the earlier question.
- Groq's free limits are small and can change (in December 2026: 10 requests a
  minute, 100 a day, 8,000 tokens a minute). Long Bangla passages use many tokens.

## Search limitations

- Neither score is a percentage of correctness. Similarity usually falls between
  0.7 and 1.0; the reranker score can be negative. Compare scores only within one
  search.
- **Banglish gets worse with reranking.** Bangla typed in English letters worked
  poorly before, and the reranker lowers it further: in the small test set the
  right passage came first for 1 of 16 such questions, against 4 to 8 without
  reranking. Type in Bangla or English, or set `RERANKER_ENABLED=false`.
- Bengali is not among the reranker's listed languages, although it did well on
  the Bangla test questions.
- Reranking makes a search take about 4 seconds instead of under 0.1 second, and
  uses about 400 MB more memory (measured on a 2-core i5-6300U).
- Keyword matching is exact: it does not link word forms such as "refund" and
  "refunds", or ছুটি and ছুটির. Matching by meaning covers much of that.
- Scanned PDFs and legacy Bijoy/SutonnyMJ fonts are not supported.
- For broken Bengali PDF text, see [OCR](#ocr-for-damaged-bengali-pdfs-optional).
- Bangla text extracted from PDFs can contain broken words. Some PDFs, for
  example ones made with XeLaTeX, also have misplaced vowel signs and missing
  spaces, and search works poorly on them. One proven repair is applied to the
  copy used for search; the stored text is never changed.

More: [ARCHITECTURE.md](ARCHITECTURE.md), [DEVELOPMENT.md](DEVELOPMENT.md),
[docs/roadmap.md](docs/roadmap.md).
