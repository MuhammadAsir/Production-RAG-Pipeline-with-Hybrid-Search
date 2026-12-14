"""Hybrid search: fuse meaning and keyword rankings, read the text from SQLite."""

from uuid import UUID

from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models.search import SearchRequest, SearchResponse, SearchResult
from app.rag.embeddings import Embedder, ModelUnavailable
from app.rag.fusion import FusedHit
from app.rag.keyword import KeywordIndex
from app.rag.retrieval import DenseRetriever, HybridRetriever, KeywordRetriever
from app.rag.text import embedding_text
from app.rag.vector_store import VectorStore, VectorStoreUnavailable
from app.rag.windows import TextTooLong
from app.repositories.index import IndexRepository


def search(
    session: Session,
    embedder: Embedder,
    store: VectorStore,
    keywords: KeywordIndex,
    request: SearchRequest,
) -> SearchResponse:
    repository = IndexRepository(session)
    _sync_keywords(repository, keywords)
    retriever = HybridRetriever(
        {"dense": DenseRetriever(embedder, store), "keyword": KeywordRetriever(keywords)}
    )
    try:
        # Ask for extra: vectors of a just-deleted document are skipped below.
        hits = retriever.retrieve(request.query, request.top_k * 2, request.document_ids)
    except TextTooLong as error:
        message = "The query is too long for the model. Please shorten it."
        raise AppError(422, "query_too_long", message) from error
    except ModelUnavailable as error:
        raise AppError(503, "model_unavailable", str(error)) from error
    except VectorStoreUnavailable as error:
        raise AppError(503, "vector_store_unavailable", str(error)) from error

    return SearchResponse(
        results=_hydrate(repository, hits, request.top_k),
        model=embedder.fingerprint,
        unindexed_documents=repository.count_unindexed(request.document_ids),
    )


def _sync_keywords(repository: IndexRepository, keywords: KeywordIndex) -> None:
    """Keyword search covers the same documents the UI calls searchable."""

    def load(document_id: UUID) -> list[tuple[int, str]]:
        from_pdf = repository.file_type(document_id) == "pdf"
        return [
            (index, embedding_text(text, from_pdf=from_pdf))
            for index, text in repository.chunks(document_id)
        ]

    keywords.sync(repository.completed_ids(), load)


def _score(value: float | None) -> float | None:
    return None if value is None else round(value, 4)


def _hydrate(repository: IndexRepository, hits: list[FusedHit], limit: int) -> list[SearchResult]:
    document_ids: set[UUID] = {hit.document_id for hit in hits}
    found = repository.passages(document_ids)
    results: list[SearchResult] = []
    for hit in hits:
        passage = found.get((hit.document_id, hit.chunk_index))
        if passage is None:
            continue
        chunk, document = passage
        results.append(
            SearchResult(
                rank=len(results) + 1,
                score=round(hit.score, 6),
                similarity=_score(hit.scores.get("dense")),
                keyword_score=_score(hit.scores.get("keyword")),
                document_id=document.id,
                filename=document.original_filename,
                file_type=document.file_type,
                chunk_index=chunk.chunk_index,
                page_start=chunk.page_start,
                page_end=chunk.page_end,
                char_start=chunk.char_start,
                char_end=chunk.char_end,
                text=chunk.text,
            )
        )
        if len(results) == limit:
            break
    return results
