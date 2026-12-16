"""Schema changes for databases created before a column existed (no Alembic yet)."""

from sqlalchemy import Engine, inspect, text


def ensure_schema(engine: Engine) -> None:
    """Idempotent. ``create_all`` adds new tables; this adds new columns to old ones."""
    columns = {column["name"] for column in inspect(engine).get_columns("documents")}
    if "owner_id" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE documents ADD COLUMN owner_id VARCHAR(64)"))
            connection.execute(
                text("CREATE INDEX IF NOT EXISTS ix_documents_owner_id ON documents (owner_id)")
            )
