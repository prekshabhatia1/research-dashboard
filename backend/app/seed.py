"""
Seed script — populates DB with 2 orgs to demo tenant isolation.
Run: python -m app.seed
"""
import sys, os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal, engine, Base
from app.models.user import User, Organization
from app.models.research import ResearchReport, WatchlistItem
from app.core.auth import hash_password

Base.metadata.create_all(bind=engine)

SAMPLE_RESULT = {
    "title": "NVIDIA Q3 2024 Analysis",
    "summary": "NVIDIA dominates the AI chip market with 122% YoY revenue growth driven by H100 GPU demand.",
    "companies": [{"ticker":"NVDA","name":"NVIDIA Corporation","price":875.39,"change_pct":12.5,"market_cap":2150000000000,"pe_ratio":65.2,"revenue":60900000000,"eps":11.93}],
    "key_insights": ["Data Center revenue up 217% YoY","Gross margin expanded to 72.7%","H100 demand exceeds supply"],
    "risk_assessment": "Key risks: export restrictions to China, AMD MI300X competition, valuation at current P/E.",
    "news_items": [{"title":"NVIDIA surpasses $2T market cap","source":"Reuters","url":"https://reuters.com","published_at":"2024-03-01T10:00:00Z","sentiment":"positive","summary":"NVIDIA became the third US company to surpass $2 trillion in market cap."}],
    "sources": [{"label":"Yahoo Finance"},{"label":"NewsAPI"},{"label":"SEC Filing"}],
}


def seed():
    db = SessionLocal()
    try:
        # Org A
        org_a = Organization(name="Alpha Capital", invite_code="ALPHA001")
        db.add(org_a); db.flush()
        admin_a = User(email="admin@alphacapital.com", name="Alice Admin", hashed_password=hash_password("password123"), role="admin", org_id=org_a.id)
        analyst_a = User(email="analyst@alphacapital.com", name="Bob Analyst", hashed_password=hash_password("password123"), role="analyst", org_id=org_a.id)
        db.add_all([admin_a, analyst_a]); db.flush()
        for title, query, tags in [
            ("NVIDIA Q3 Analysis", "Analyze NVIDIA Q3 earnings", ["Q3 Earnings"]),
            ("Tesla Risk Assessment", "Key risks for Tesla in 2024", ["Risk"]),
            ("AMD vs Intel", "Compare AMD and Intel financials", ["Comparison"]),
        ]:
            db.add(ResearchReport(title=title, query=query, result=SAMPLE_RESULT, tags=tags, user_id=admin_a.id, org_id=org_a.id))
        for ticker, name in [("NVDA","NVIDIA"),("TSLA","Tesla"),("AMD","Advanced Micro Devices")]:
            db.add(WatchlistItem(ticker=ticker, company_name=name, user_id=admin_a.id, org_id=org_a.id))

        # Org B — completely separate data
        org_b = Organization(name="Beta Investments", invite_code="BETA001")
        db.add(org_b); db.flush()
        admin_b = User(email="admin@betainvest.com", name="Carol Beta", hashed_password=hash_password("password123"), role="admin", org_id=org_b.id)
        db.add(admin_b); db.flush()
        for title, query in [("JPMorgan Balance Sheet","Analyze JPMorgan capital position"),("Goldman Sachs Overview","Goldman Q4 performance")]:
            db.add(ResearchReport(title=title, query=query, result=SAMPLE_RESULT, tags=["Banking"], user_id=admin_b.id, org_id=org_b.id))
        db.add(WatchlistItem(ticker="JPM", company_name="JPMorgan Chase", user_id=admin_b.id, org_id=org_b.id))

        db.commit()
        print("\nSeed complete!\n")
        print("Org A — Alpha Capital (invite: ALPHA001)")
        print("  admin@alphacapital.com / password123  (admin)")
        print("  analyst@alphacapital.com / password123  (analyst)")
        print("\nOrg B — Beta Investments (invite: BETA001)")
        print("  admin@betainvest.com / password123  (admin)")
    except Exception as e:
        db.rollback(); print(f"Seed failed: {e}"); raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
