"""Retrievers turn a query into ranked chunk references.

Later phases can add more retrievers with the same shape and combine them.
"""

from collections.abc import Sequence
from typing import Protocol
from uuid import UUID

from app.rag.embeddings import Embedder
from app.rag.text import normalize
from app.rag.vector_store import Hit, VectorStore


class Retriever(Protocol):
    def retrieve(
        self, query: str, limit: int, document_ids: Sequence[UUID] | None = None
    ) -> list[Hit]: ...


class DenseRetriever:
    def __init__(self, embedder: Embedder, store: VectorStore) -> None:
        self.embedder = embedder
        self.store = store

    def retrieve(
        self, query: str, limit: int, document_ids: Sequence[UUID] | None = None
    ) -> list[Hit]:
        """The best ``limit`` chunks, each once, scored by its best window."""
        vector = self.embedder.embed_query(normalize(query))
        wanted = limit
        while True:
            hits = self.store.search(vector, wanted, document_ids)
            best: dict[tuple[UUID, int], Hit] = {}
            for hit in hits:  # highest score first
                best.setdefault((hit.document_id, hit.chunk_index), hit)
            if len(best) >= limit or len(hits) < wanted:
                return list(best.values())[:limit]
            wanted *= 2  # several windows of the same chunks: look further
