"""Retrieval-augmented generation pipeline.

Phase 2 provides text extraction and chunking. Code here must not import
FastAPI, SQLAlchemy or anything from ``app.api``, so the pipeline can be tested
and evaluated on its own. See ARCHITECTURE.md.
"""
