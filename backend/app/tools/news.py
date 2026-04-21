import os
import requests
from datetime import datetime, timedelta
from app.core.config import settings


# Simple keyword-based sentiment classifier
# Good enough for this project — swap for a proper NLP model if needed
POSITIVE_WORDS = {"beat", "surges", "record", "growth", "profit", "upgrade", "strong", "gains", "rises", "bullish"}
NEGATIVE_WORDS = {"miss", "falls", "loss", "decline", "lawsuit", "cut", "weak", "drops", "bearish", "recall", "layoffs"}


def classify_sentiment(text: str) -> str:
    words = set(text.lower().split())
    pos = len(words & POSITIVE_WORDS)
    neg = len(words & NEGATIVE_WORDS)
    if pos > neg:
        return "positive"
    if neg > pos:
        return "negative"
    return "neutral"


def get_news(company: str, days: int = 30) -> dict:
    """
    Fetches recent news articles for a company.
    Called by the AI agent when the query involves news or sentiment.

    Args:
        company: Company name or ticker e.g. "NVIDIA" or "NVDA"
        days: How many days back to search
    """
    if not settings.NEWS_API_KEY:
        return _mock_news(company)

    from_date = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")

    try:
        response = requests.get(
            "https://newsapi.org/v2/everything",
            params={
                "q":        company,
                "from":     from_date,
                "sortBy":   "publishedAt",
                "language": "en",
                "pageSize": 10,
                "apiKey":   settings.NEWS_API_KEY,
            },
            timeout=10,
        )
        data = response.json()

        articles = []
        for a in data.get("articles", []):
            title = a.get("title", "")
            desc  = a.get("description", "") or ""
            articles.append({
                "title":        title,
                "source":       a.get("source", {}).get("name", ""),
                "url":          a.get("url", ""),
                "published_at": a.get("publishedAt", ""),
                "summary":      desc[:200],
                "sentiment":    classify_sentiment(title + " " + desc),
            })

        return {"company": company, "articles": articles, "source": "NewsAPI"}

    except Exception as e:
        return {"error": str(e), "company": company, "source": "NewsAPI"}


def _mock_news(company: str) -> dict:
    """Fallback mock data when NEWS_API_KEY is not set."""
    return {
        "company": company,
        "source": "Mock Data",
        "articles": [
            {
                "title":        f"{company} reports strong quarterly earnings",
                "source":       "Financial Times",
                "url":          "https://ft.com",
                "published_at": datetime.now().isoformat(),
                "summary":      f"{company} exceeded analyst expectations with record revenue growth.",
                "sentiment":    "positive",
            },
            {
                "title":        f"Analysts upgrade {company} price target",
                "source":       "Reuters",
                "url":          "https://reuters.com",
                "published_at": datetime.now().isoformat(),
                "summary":      f"Multiple analysts raised their price targets for {company} following strong guidance.",
                "sentiment":    "positive",
            },
            {
                "title":        f"{company} faces increased competition in key markets",
                "source":       "Bloomberg",
                "url":          "https://bloomberg.com",
                "published_at": datetime.now().isoformat(),
                "summary":      f"New entrants are putting pressure on {company}'s market share.",
                "sentiment":    "negative",
            },
        ],
    }
