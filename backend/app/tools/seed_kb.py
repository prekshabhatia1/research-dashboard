"""
Run this once to populate the vector store with sample filings.
Usage: python -m app.tools.seed_kb
"""
from app.tools.knowledge_base import ingest_document

SAMPLE_DOCUMENTS = [
    {
        "id": "nvda_10k_2024",
        "company": "NVIDIA",
        "source": "NVIDIA 10-K 2024",
        "doc_type": "10-K",
        "text": """
        NVIDIA Corporation reported record revenue of $60.9 billion for fiscal year 2024,
        representing a 122% increase year-over-year. Data Center revenue reached $47.5 billion,
        up 217% from fiscal 2023, driven by strong demand for AI and accelerated computing.
        Gross margin expanded to 72.7% from 56.9% in the prior year.
        The company returned $15.4 billion to shareholders through buybacks and dividends.
        Gaming revenue was $10.4 billion, up 15% year-over-year.
        NVIDIA's H100 GPU became the de facto standard for large language model training.
        Operating income was $32.9 billion, up 681% from fiscal 2023.
        EPS (diluted) was $11.93, up 586% year-over-year.
        """,
    },
    {
        "id": "amd_10k_2024",
        "company": "AMD",
        "source": "AMD 10-K 2024",
        "doc_type": "10-K",
        "text": """
        AMD reported annual revenue of $22.7 billion for 2023, a 4% decrease from 2022.
        Data Center segment revenue was $6.5 billion, up 7% year-over-year.
        The MI300X GPU launched in late 2023, targeting AI training and inference workloads.
        Client segment recovered with $4.7 billion in revenue following inventory correction.
        Gross margin was 46%, down from 48% the prior year due to product mix.
        AMD gained market share in server CPUs with the EPYC Genoa lineup.
        R&D spending increased to $5.9 billion as the company accelerates AI roadmap.
        """,
    },
    {
        "id": "tsla_10k_2023",
        "company": "Tesla",
        "source": "Tesla 10-K 2023",
        "doc_type": "10-K",
        "text": """
        Tesla reported total revenue of $96.8 billion for 2023, up 19% from 2022.
        Automotive revenue was $82.4 billion including $1.8 billion in regulatory credits.
        The company delivered 1.81 million vehicles, a 38% increase year-over-year.
        Gross margin declined to 17.6% from 25.6% due to aggressive price reductions.
        Energy generation and storage revenue doubled to $6.0 billion.
        Free cash flow was $4.4 billion. Cash and equivalents stood at $29.1 billion.
        Tesla opened the Gigafactory Texas and expanded Berlin capacity significantly.
        Full Self-Driving (Supervised) version 12 launched using end-to-end neural networks.
        """,
    },
]


def seed():
    for doc in SAMPLE_DOCUMENTS:
        result = ingest_document(
            doc_id=doc["id"],
            text=doc["text"],
            metadata={
                "company":  doc["company"],
                "source":   doc["source"],
                "doc_type": doc["doc_type"],
            },
        )
        print(f"Ingested {doc['id']}: {result['ingested']} chunks")
    print("Knowledge base seeded.")


if __name__ == "__main__":
    seed()
