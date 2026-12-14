"""Request-scoped dependencies."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.services.documents import DocumentService


def get_app_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_session(request: Request) -> Iterator[Session]:
    with request.app.state.session_factory() as session:
        yield session


def get_document_service(
    request: Request, session: Annotated[Session, Depends(get_session)]
) -> DocumentService:
    return DocumentService(
        session,
        request.app.state.storage,
        request.app.state.settings,
        on_change=request.app.state.worker.wake,
    )
