from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.models.index import IndexState


class FileType(StrEnum):
    PDF = "pdf"
    TXT = "txt"
    MD = "md"


class DocumentStatus(StrEnum):
    PROCESSING = "processing"
    READY = "ready"
    FAILED = "failed"


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    original_filename: str
    file_type: FileType
    file_size: int
    status: DocumentStatus
    uploaded_at: datetime
    page_count: int | None
    pages_without_text: int | None
    error_message: str | None
    index: IndexState | None = None  # null until the text has been extracted


class DocumentDetail(DocumentRead):
    chunk_count: int


class DocumentList(BaseModel):
    items: list[DocumentRead]
    total: int
    max_upload_bytes: int
