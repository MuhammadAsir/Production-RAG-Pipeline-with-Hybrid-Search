from typing import Annotated

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.api.deps import User, get_app_settings, get_session, require_admin
from app.core.config import Settings
from app.models.index import IndexOverview, IndexStatus, RebuildResult
from app.repositories.index import IndexRepository

router = APIRouter(prefix="/index", tags=["index"])
Database = Annotated[Session, Depends(get_session)]


@router.get("/status", response_model=IndexOverview)
def index_status(
    request: Request,
    session: Database,
    settings: Annotated[Settings, Depends(get_app_settings)],
    user: User,
):
    embedder = request.app.state.embedder
    counts = IndexRepository(session).counts(None if user.is_admin else user.id)
    return IndexOverview(
        model=embedder.fingerprint,
        model_available=embedder.available(),
        store="server" if settings.qdrant_url else "embedded",
        problem=request.app.state.indexer.problem,
        **{state.value: counts.get(state, 0) for state in IndexStatus},
    )


@router.post(
    "/rebuild",
    response_model=RebuildResult,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(require_admin)],  # re-embeds everyone's documents
)
def rebuild_index(request: Request, session: Database):
    queued = IndexRepository(session).queue_all()
    session.commit()
    request.app.state.worker.wake()
    return RebuildResult(queued=queued)
