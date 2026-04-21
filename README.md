# Investment Research Dashboard

AI-powered research platform for financial analysts. Type a natural language query — the AI agent fetches stock data, news, and SEC filings, then returns a structured, source-attributed report in seconds.

**Option A** from the Klypup Applied AI Intern assessment.

---

## Screenshots

> Run the app and add screenshots here before submitting.
> Suggested screens: Dashboard home, Research query + results, Saved reports list, Report detail with tags, Watchlist, Login/Signup.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), Tailwind CSS, Recharts, Zustand |
| Backend | FastAPI (Python 3.11), SQLAlchemy, Pydantic |
| Database | PostgreSQL 16 |
| AI | Claude API (tool-use / agentic loop) |
| Vector Store | ChromaDB + sentence-transformers |
| Market Data | yfinance (Yahoo Finance) |
| News | NewsAPI |
| Auth | JWT (python-jose + bcrypt) |

---

## Quick Start (Docker — recommended)

### 1. Clone and configure

```bash
git clone <your-repo-url>
cd research-dashboard
cp .env.example .env
```

Edit `.env` and fill in:
```
ANTHROPIC_API_KEY=sk-ant-...    # Required — get from console.anthropic.com
NEWS_API_KEY=...                 # Optional — get free key from newsapi.org
JWT_SECRET=any-long-random-string
```

### 2. Start everything

```bash
docker-compose up --build
```

This starts:
- PostgreSQL on port 5432
- FastAPI backend on port 8000
- Next.js frontend on port 3000

### 3. Seed the database

In a new terminal:

```bash
# Create demo users and sample reports
docker-compose exec backend python -m app.seed

# Ingest sample SEC filings into the vector store
docker-compose exec backend python -m app.tools.seed_kb
```

### 4. Open the app

Navigate to **http://localhost:3000**

**Demo accounts (created by seed):**

| Email | Password | Role | Org |
|-------|----------|------|-----|
| admin@alphacapital.com | password123 | admin | Alpha Capital |
| analyst@alphacapital.com | password123 | analyst | Alpha Capital |
| admin@betainvest.com | password123 | admin | Beta Investments |

---

## Manual Setup (without Docker)

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Set environment variables
cp ../.env.example .env
# Edit .env with your values

# Start Postgres separately, then:
uvicorn app.main:app --reload --port 8000

# Seed data
python -m app.seed
python -m app.tools.seed_kb
```

### Frontend

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

---

## Features

- **AI Research Agent** — Claude decides which tools to call based on the query. Asks only for news? Only the news tool runs. Mentions filings? The vector store is queried.
- **Structured Results** — Company cards, stock metrics, sentiment-tagged news, key insights, risk assessment. Every data point shows its source.
- **Multi-Tenant** — Organizations are fully isolated. Org A cannot see Org B's reports.
- **RBAC** — Admin role sees invite code and org members. Analyst role has research access.
- **Saved Reports** — Full CRUD. Tag reports, search by title or query, filter by tag.
- **Watchlist** — Track companies for quick research access.
- **Knowledge Base** — ChromaDB vector store with sample SEC 10-K filings for NVIDIA, AMD, Tesla.

---

## Demo Workflows (for interview)

### 1. Core AI feature
1. Login as `admin@alphacapital.com`
2. Click "New Research"
3. Type: *"Analyze NVIDIA's recent performance and compare with AMD"*
4. Watch the agent call market data + news tools
5. See structured cards, metrics, sentiment news, source attribution

### 2. Multi-tenant isolation
1. Login as `admin@alphacapital.com` → Reports shows NVIDIA/Tesla/AMD reports
2. Logout → Login as `admin@betainvest.com` → Reports shows only JPMorgan/Goldman
3. Neither org can see the other's data

### 3. Role-based access
1. Login as `admin@alphacapital.com` → My Org page shows invite code + all members
2. Login as `analyst@alphacapital.com` → invite code is hidden, admin settings unavailable

---

## Project Structure

```
research-dashboard/
├── backend/
│   ├── app/
│   │   ├── api/           # Route handlers (auth, research, reports, watchlist, orgs)
│   │   ├── core/          # Config, database session, auth/JWT utilities
│   │   ├── models/        # SQLAlchemy ORM models
│   │   ├── services/      # AI agent orchestration
│   │   ├── tools/         # Data tools (market data, news, knowledge base)
│   │   ├── main.py        # FastAPI app entry point
│   │   └── seed.py        # Demo data seed script
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   └── src/
│       ├── app/           # Next.js App Router pages
│       ├── components/    # React components (CompanyCard, NewsCard, StockChart)
│       ├── hooks/         # useAuth, useResearch
│       ├── lib/           # Axios API client
│       └── types/         # TypeScript interfaces
├── docker-compose.yml
├── .env.example
├── ARCHITECTURE.md
├── DECISIONS.md
└── README.md
```

---

## Known Limitations

- Sentiment analysis uses a keyword classifier, not a proper NLP model (e.g. FinBERT)
- SEC filing corpus is 3 sample documents — not real EDGAR filings
- No real-time streaming (AI response is synchronous)
- No automated test suite
- No caching — repeated queries hit the APIs each time
- Mobile layout is functional but not optimised

---

## Environment Variables

See `.env.example` for all variables. Required:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Random secret for signing JWTs |
| `ANTHROPIC_API_KEY` | Claude API key |

Optional (mock data used if not set):

| Variable | Description |
|----------|-------------|
| `NEWS_API_KEY` | newsapi.org free tier key |
| `FMP_API_KEY` | Financial Modeling Prep (yfinance used by default) |
