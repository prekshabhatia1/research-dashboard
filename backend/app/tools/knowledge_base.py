import os
import chromadb
from chromadb.utils import embedding_functions

# Use ChromaDB with a local sentence-transformer model (no API key needed)
CHROMA_PATH = os.getenv("CHROMA_PATH", "./chroma_db")

_client = None
_collection = None


def _get_collection():
    """Lazily initialise ChromaDB — only runs once."""
    global _client, _collection
    if _collection is None:
        _client = chromadb.PersistentClient(path=CHROMA_PATH)
        ef = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name="all-MiniLM-L6-v2"  # Small, fast, free
        )
        _collection = _client.get_or_create_collection(
            name="sec_filings",
            embedding_function=ef,
        )
    return _collection


def ingest_document(doc_id: str, text: str, metadata: dict):
    """
    Ingestion pipeline: chunk the document, embed it, store in ChromaDB.
    Call this once per document during setup / seeding.
    
    Chunking strategy: 500-char chunks with 50-char overlap so context
    isn't lost at chunk boundaries.
    """
    collection = _get_collection()
    chunk_size = 500
    overlap    = 50
    chunks     = []
    ids        = []

    i = 0
    chunk_num = 0
    while i < len(text):
        chunk = text[i : i + chunk_size]
        chunks.append(chunk)
        ids.append(f"{doc_id}_chunk_{chunk_num}")
        chunk_num += 1
        i += chunk_size - overlap  # slide with overlap

    metadatas = [metadata] * len(chunks)
    collection.add(documents=chunks, ids=ids, metadatas=metadatas)
    return {"ingested": len(chunks), "doc_id": doc_id}


def query_knowledge_base(query: str, company: str = "", n_results: int = 4) -> dict:
    """
    Semantic search over ingested SEC filings and earnings reports.
    Called by the AI agent when the query involves filings or fundamentals.

    Args:
        query: Natural language question e.g. "What is NVIDIA's gross margin?"
        company: Optional filter by company name
        n_results: Number of chunks to return
    """
    try:
        collection = _get_collection()

        where = {"company": company} if company else None

        results = collection.query(
            query_texts=[query],
            n_results=n_results,
            where=where,
        )

        docs = results.get("documents", [[]])[0]
        metas = results.get("metadatas", [[]])[0]

        passages = [
            {
                "text":     doc,
                "source":   meta.get("source", "SEC Filing"),
                "company":  meta.get("company", ""),
                "doc_type": meta.get("doc_type", ""),
            }
            for doc, meta in zip(docs, metas)
        ]

        return {"query": query, "passages": passages, "source": "ChromaDB / SEC Filings"}

    except Exception as e:
        return {"error": str(e), "query": query, "source": "ChromaDB"}
