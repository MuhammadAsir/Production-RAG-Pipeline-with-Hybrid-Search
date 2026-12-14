from typing import Annotated

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import get_session
from app.models.search import SearchRequest, SearchResponse
from app.services import search as search_service

router = APIRouter(tags=["search"])


@router.post("/search", response_model=SearchResponse)
def search(body: SearchRequest, request: Request, session: Annotated[Session, Depends(get_session)]):
    state = request.app.state
    return search_service.search(
        session,
        state.embedder,
        state.vector_store,
        state.keyword_index,
        body,
        reranker=state.reranker,
        candidates=state.settings.rerank_candidates,
    )
