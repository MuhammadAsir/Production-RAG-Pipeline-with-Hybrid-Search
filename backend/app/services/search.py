"""Semantic search: rank with the vector store, read the text from SQLite."""

from uuid import UUID

from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models.search import SearchRequest, SearchResponse, SearchResult
from app.rag.embeddings import Embedder, ModelUnavailable
from app.rag.retrieval import DenseRetriever
from app.rag.vector_store import Hit, VectorStore, VectorStoreUnavailable
from app.rag.windows import TextTooLong
from app.repositories.index import IndexRepository


def search(
    session: Session, embedder: Embedder, store: VectorStore, request: SearchRequest
) -> SearchResponse:
    try:
        # Ask for extra: vectors of a just-deleted document are skipped below.
        hits = DenseRetriever(embedder, store).retrieve(
            request.query, request.top_k * 2, request.document_ids
        )
    except TextTooLong as error:
        message = "The query is too long for the model. Please shorten it."
        raise AppError(422, "query_too_long", message) from error
    except ModelUnavailable as error:
        raise AppError(503, "model_unavailable", str(error)) from error
    except VectorStoreUnavailable as error:
        raise AppError(503, "vector_store_unavailable", str(error)) from error

    repository = IndexRepository(session)
    return SearchResponse(
        results=_hydrate(repository, hits, request.top_k),
        model=embedder.fingerprint,
        unindexed_documents=repository.count_unindexed(request.document_ids),
    )


def _hydrate(repository: IndexRepository, hits: list[Hit], limit: int) -> list[SearchResult]:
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
                score=round(hit.score, 4),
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
