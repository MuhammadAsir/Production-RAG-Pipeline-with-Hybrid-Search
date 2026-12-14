"""Retrieval quality with the real model and vector store.

Slow and needs the downloaded model, so it only runs on request:
``pytest -m model -s``
"""

import json
from pathlib import Path
from uuid import uuid5, NAMESPACE_URL

import pytest

from app.core.config import Settings
from app.rag.factory import build_embedder
from app.rag.retrieval import DenseRetriever
from app.rag.text import embedding_text
from app.rag.vector_store import QdrantVectorStore, VectorRecord

pytestmark = pytest.mark.model

CORPUS = json.loads(
    (Path(__file__).parent / "data" / "retrieval_corpus.json").read_text(encoding="utf-8")
)
IDS = [uuid5(NAMESPACE_URL, topic["topic"]) for topic in CORPUS]
# name: (query field, passage field, required top-3 share or None to report only)
CASES = {
    "English -> English": ("query_en", "passage_en", 0.9),
    "Bangla -> Bangla": ("query_bn", "passage_bn", 0.9),
    "English -> Bangla": ("query_en", "passage_bn", None),
    "Bangla -> English": ("query_bn", "passage_en", None),
    "Mixed -> English": ("query_mixed", "passage_en", None),
    "Mixed -> Bangla": ("query_mixed", "passage_bn", None),
    "Banglish -> Bangla": ("query_banglish", "passage_bn", None),
    "Banglish -> English": ("query_banglish", "passage_en", None),
}


@pytest.fixture(scope="module")
def retrievers():
    embedder = build_embedder(Settings())
    if not embedder.available():
        pytest.skip("model not downloaded: python -m app.download_model")
    built = {}
    for passage in ("passage_en", "passage_bn"):
        store = QdrantVectorStore(passage, embedder.dimensions, path=":memory:")
        vectors = embedder.embed_passages(
            [embedding_text(topic[passage], from_pdf=False) for topic in CORPUS]
        )
        store.upsert([VectorRecord(i, 0, v) for i, v in zip(IDS, vectors, strict=True)])
        built[passage] = DenseRetriever(embedder, store)
    return built


@pytest.mark.parametrize("case", CASES)
def test_retrieval_quality(retrievers, case):
    query_field, passage_field, required = CASES[case]
    ranks = []
    for document_id, topic in zip(IDS, CORPUS, strict=True):
        hits = retrievers[passage_field].retrieve(topic[query_field], len(CORPUS))
        ranks.append([hit.document_id for hit in hits].index(document_id) + 1)
    top1 = sum(rank == 1 for rank in ranks) / len(ranks)
    top3 = sum(rank <= 3 for rank in ranks) / len(ranks)
    print(f"\n{case:20} top1 {top1:4.0%}  top3 {top3:4.0%}  ({len(ranks)} queries)")
    if required:
        assert top3 >= required
