"""Build the configured embedder, reranker and vector store."""

from dataclasses import replace

from app.core.config import Settings
from app.rag.embeddings import PROFILES, EmbeddingProfile, FastEmbedEmbedder
from app.rag.reranking import MMARCO, FastEmbedReranker
from app.rag.vector_store import QdrantVectorStore


def get_profile(settings: Settings) -> EmbeddingProfile:
    try:
        profile = PROFILES[settings.embedding_profile]
    except KeyError:
        known = ", ".join(PROFILES)
        raise ValueError(f"Unknown EMBEDDING_PROFILE. Choose one of: {known}") from None
    if settings.embedding_model_file:
        profile = replace(profile, model_file=settings.embedding_model_file)
    return profile


def build_embedder(settings: Settings) -> FastEmbedEmbedder:
    return FastEmbedEmbedder(
        get_profile(settings),
        settings.model_dir,
        batch_size=settings.embedding_batch_size,
        threads=settings.embedding_threads,
    )


def build_reranker(settings: Settings) -> FastEmbedReranker:
    profile = MMARCO
    if settings.reranker_model_file:
        profile = replace(profile, model_file=settings.reranker_model_file)
    return FastEmbedReranker(
        profile,
        settings.model_dir,
        batch_size=settings.embedding_batch_size,
        threads=settings.embedding_threads,
    )


def build_vector_store(settings: Settings, fingerprint: str, dimensions: int) -> QdrantVectorStore:
    api_key = settings.qdrant_api_key.get_secret_value() if settings.qdrant_api_key else None
    return QdrantVectorStore(
        fingerprint,
        dimensions,
        path=None if settings.qdrant_url else str(settings.qdrant_path),
        url=settings.qdrant_url,
        api_key=api_key,
    )
