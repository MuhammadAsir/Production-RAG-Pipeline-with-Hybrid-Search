"""Load the sample documents into the read-only demo workspace.

    python -m app.seed_demo            # add the ones that are missing
    python -m app.seed_demo --replace  # delete and add them all again

Reads ``demo_docs/manifest.json``. A running backend picks the new documents up
and indexes them by itself; scanned samples are queued for OCR when it is installed.
"""

import json
import sys
from pathlib import Path

from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.db.migrate import ensure_schema
from app.db.session import build_engine
from app.db.tables import Base
from app.rag.extraction import PDF_LOCK
from app.rag.ocr import TesseractOcr
from app.services.documents import DocumentService
from app.services.storage import FileStorage

CONTENT_TYPES = {".pdf": "application/pdf", ".txt": "text/plain", ".md": "text/markdown"}


def main(argv: list[str]) -> int:
    settings = get_settings()
    manifest_path = settings.demo_dir / "manifest.json"
    if not manifest_path.is_file():
        print(f"No manifest at {manifest_path}")
        return 1
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    engine = build_engine(settings.sqlalchemy_url)
    Base.metadata.create_all(engine)
    ensure_schema(engine)
    ocr_available = TesseractOcr(settings.tessdata_dir, PDF_LOCK).available()
    with sessionmaker(engine, expire_on_commit=False)() as session:
        service = DocumentService(
            session, FileStorage(settings.upload_dir), settings, owner_id=settings.demo_owner_id
        )
        existing = {d.original_filename: d for d in service.list_page(200, 0)[0]}
        for entry in manifest["documents"]:
            name = entry["file"]
            if name in existing:
                if "--replace" not in argv:
                    print(f"kept     {name}")
                    continue
                service.delete(existing[name].id)
            path: Path = settings.demo_dir / name
            with path.open("rb") as stream:
                document = service.upload(name, CONTENT_TYPES[path.suffix], stream)
            print(f"{document.status:8} {name}")
            if document.status == "ready" and entry.get("ocr") and ocr_available:
                try:
                    service.request_ocr(document.id, available=True)
                    print("         OCR queued")
                except Exception as error:  # the sample still works without OCR
                    print(f"         OCR not queued: {error}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
