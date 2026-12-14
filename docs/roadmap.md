# Roadmap

Proposed order. Each phase is reviewed before the next begins.

1. **Foundation** (done): app shell, API skeleton, configuration, docs.
2. **Document ingestion** (done): upload, validation, parsing with page numbers, chunking.
3. **Indexing and dense retrieval** (done): multilingual embeddings, Qdrant, search page.
4. **Evaluation baseline**: question set, recall@k and MRR.
5. **Hybrid retrieval**: BM25 and RRF (done, built before item 4); reranking next,
   each measured against the baseline.
6. **Answering**: Groq generation, citations, chat UI.
7. **Hardening**: authentication, deployment.
