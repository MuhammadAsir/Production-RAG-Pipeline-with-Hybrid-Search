# Known limitations

**Retrieval and answers**
- Fully scanned (image-only) PDFs are rejected. OCR only repairs PDFs whose Bengali text is damaged on extraction.
- OCR makes mistakes, mostly in titles, English words and formulas. Citations to OCR text are labelled.
- The reranker is an mMARCO cross-encoder. Do not assume it works equally well for Bengali, mixed-language or romanised Bengali ("Banglish") queries; those are reported, not guaranteed.
- Tables and formulas are flattened to text. Questions about one cell can fail.
- Chat is not streamed: citations are verified after the whole answer exists.
- A citation shows which passage the model used, not that it supports every word.

**Architecture**
- One backend process (embedded Qdrant, SQLite, in-memory BM25 index that grows with the corpus). Scaling out needs a Qdrant server and PostgreSQL.
- Rate limiting is per process and resets on restart.
- No migrations framework: new columns are added by a small startup step.

**Hosting (free tiers)**
- Supabase pauses idle free projects after a week; Oracle may reclaim idle free VMs; Vercel Hobby is for non-commercial use. See [DEPLOYMENT.md](DEPLOYMENT.md).
- Default model files are x86-64 exports. ARM64 is unverified.

**Front end**
- The UI has type checks, lint and a production build, but **no automated browser tests**, and it has not been tested on real devices. Use [QA-CHECKLIST.md](QA-CHECKLIST.md).
- The PDF preview needs a modern browser; if it cannot draw a page the cited passage is still shown.
- Light and dark themes exist; high-contrast mode is untested.
- Chat history needs the SQL migration in Supabase; it is not saved in the public demo, and the sidebar has no cross-device live sync (reload to see chats made elsewhere).
- Answers are not streamed; the "thinking" steps on screen are an estimate of the real stages, and the quick letter-by-letter reveal of a new answer is only a visual effect.
