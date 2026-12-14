from typing import Annotated

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import get_session
from app.models.chat import ChatRequest, ChatResponse
from app.services import chat as chat_service

router = APIRouter(tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
def chat(body: ChatRequest, request: Request, session: Annotated[Session, Depends(get_session)]):
    state = request.app.state
    return chat_service.chat(
        session,
        state.embedder,
        state.vector_store,
        state.keyword_index,
        state.generator,
        body,
        reranker=state.reranker,
        candidates=state.settings.rerank_candidates,
        top_k=state.settings.chat_top_k,
        upload_dir=state.settings.upload_dir,
    )
