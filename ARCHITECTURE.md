# Architecture Document

## 1. System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser (Next.js)                     │
│  Dashboard │ Research │ Reports │ Watchlist │ Auth Pages     │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS / REST JSON
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   FastAPI Backend (:8000)                    │
│                                                             │
│  ┌──────────────┐  ┌───────────┐  ┌──────────────────────┐ │
│  │ Auth + JWT   │  │  Tenant   │  │   Input Validation   │ │
│  │ Middleware   │  │  Scoping  │  │   (Pydantic)         │ │
│  └──────┬───────┘  └─────┬─────┘  └──────────────────────┘ │
│         │                │                                   │
│  ┌──────▼────────────────▼──────────────────────────────┐   │
│  │                    API Routers                        │   │
│  │  /auth  /research  /reports  /watchlist  /orgs       │   │
│  └──────────────────────┬───────────────────────────────┘   │
│                         │                                    │
│  ┌──────────────────────▼───────────────────────────────┐   │
│  │               AI Agent Service                        │   │
│  │  1. Sends query + tool definitions to Claude          │   │
│  │  2. Claude returns tool_use blocks                    │   │
│  │  3. Agent executes tools                              │   │
│  │  4. Sends results back to Claude                      │   │
│  │  5. Claude returns structured JSON                    │   │
│  └──────────────────────┬───────────────────────────────┘   │
│                         │                                    │
│  ┌──────────┐  ┌────────┴──────┐  ┌─────────────────────┐  │
│  │  Market  │  │     News      │  │   Knowledge Base    │  │
│  │  Data    │  │   + Sentiment │  │   (ChromaDB)        │  │
│  │ (yfinance│  │  (NewsAPI)    │  │   SEC Filings       │  │
│  └──────────┘  └───────────────┘  └─────────────────────┘  │
└──────────────────────────┬──────────────────────────────────┘
                           │ SQLAlchemy ORM
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  PostgreSQL Database                         │
│   organizations │ users │ research_reports │ watchlist_items │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Data Flow Diagram

Tracing a full research query from UI to rendered result:

```
User types query → clicks "Run"
        │
        ▼
[Frontend] POST /api/research/query
  { query: "Analyze NVIDIA...", save: true }
        │
        ▼
[FastAPI] Auth Middleware
  - Extracts JWT from Authorization header
  - Decodes: { user_id, org_id, role }
  - Loads User from DB
  - Injects current_user into route handler
        │
        ▼
[FastAPI] research.router → run_research()
  - Validates payload (Pydantic)
  - Calls run_research_agent(query)
        │
        ▼
[Agent] Claude API call #1
  - Sends: system prompt + user query + TOOL_DEFINITIONS
  - Claude reads query, decides: needs stock data + news
  - Returns: stop_reason="tool_use"
    [tool_use: get_stock_data(ticker="NVDA")]
    [tool_use: get_news(company="NVIDIA")]
        │
        ▼
[Agent] Executes tools (Python functions)
  - get_stock_data("NVDA") → yfinance → { price, metrics, history }
  - get_news("NVIDIA")     → NewsAPI  → { articles, sentiments }
        │
        ▼
[Agent] Claude API call #2
  - Sends: original messages + tool_results
  - Claude synthesizes all data
  - Returns: stop_reason="end_turn"
    { title, summary, companies, news_items, key_insights, sources }
        │
        ▼
[FastAPI] Saves ResearchReport to PostgreSQL
  - report.org_id = current_user.org_id  ← tenant scoping
  - report.result = structured JSON
        │
        ▼
[Frontend] Receives structured JSON
  - result.companies   → <CompanyCard> components
  - result.news_items  → <NewsCard> with sentiment badge
  - result.key_insights → blue insight list
  - result.sources     → attribution footer
        │
        ▼
User sees fully structured, source-attributed report
```

---

## 3. Database Schema / ER Diagram

```
┌─────────────────────┐         ┌──────────────────────────┐
│    organizations    │         │          users           │
├─────────────────────┤         ├──────────────────────────┤
│ id          UUID PK │◄────────│ id           UUID PK     │
│ name        VARCHAR │  1:many │ email        VARCHAR UQ  │
│ invite_code VARCHAR │         │ name         VARCHAR     │
│ created_at  TIMESTAMP         │ hashed_pass  VARCHAR     │
└─────────────────────┘         │ role         ENUM        │
                                │   (admin/analyst)        │
                                │ is_active    BOOLEAN     │
                                │ org_id       UUID FK ────┤
                                │ created_at   TIMESTAMP   │
                                └──────────────────────────┘
                                          │
                        ┌─────────────────┴──────────────────┐
                        │                                     │
              ┌─────────▼──────────────┐      ┌──────────────▼──────────┐
              │    research_reports    │      │     watchlist_items     │
              ├────────────────────────┤      ├─────────────────────────┤
              │ id          UUID PK    │      │ id           UUID PK    │
              │ title       VARCHAR    │      │ ticker       VARCHAR    │
              │ query       TEXT       │      │ company_name VARCHAR    │
              │ result      JSON       │      │ added_at     TIMESTAMP  │
              │ tags        VARCHAR[]  │      │ user_id      UUID FK    │
              │ created_at  TIMESTAMP  │      │ org_id       UUID FK    │
              │ updated_at  TIMESTAMP  │      └─────────────────────────┘
              │ user_id     UUID FK    │
              │ org_id      UUID FK    │
              └────────────────────────┘

Indexes:
  users.email                    (unique)
  organizations.invite_code      (unique)
  research_reports.org_id        (for tenant queries)
  research_reports.tags          (GIN index for array search)
  watchlist_items.user_id        (for per-user queries)
```

---

## 4. AI Orchestration Flow

```
                    ┌──────────────────┐
                    │   User Query     │
                    │ "Analyze NVIDIA  │
                    │  compare AMD"    │
                    └────────┬─────────┘
                             │
                    ┌────────▼─────────┐
                    │  Claude API #1   │
                    │                  │
                    │  Input:          │
                    │  - System prompt │
                    │  - User query    │
                    │  - 3 tool defs   │
                    │                  │
                    │  Output:         │
                    │  tool_use blocks │
                    └────────┬─────────┘
                             │
             ┌───────────────┼───────────────┐
             │               │               │
    ┌────────▼───┐  ┌────────▼───┐  ┌───────▼──────┐
    │get_stock   │  │get_stock   │  │  get_news    │
    │data("NVDA")│  │data("AMD") │  │ ("NVIDIA")   │
    │            │  │            │  │              │
    │→ yfinance  │  │→ yfinance  │  │→ NewsAPI     │
    └────────┬───┘  └────────┬───┘  └───────┬──────┘
             │               │               │
             └───────────────┼───────────────┘
                             │ tool_results
                    ┌────────▼─────────┐
                    │  Claude API #2   │
                    │                  │
                    │  Input:          │
                    │  - All previous  │
                    │  - Tool results  │
                    │                  │
                    │  Output:         │
                    │  Structured JSON │
                    └────────┬─────────┘
                             │
                    ┌────────▼─────────┐
                    │  Structured      │
                    │  Report JSON     │
                    │                  │
                    │  - title         │
                    │  - summary       │
                    │  - companies[]   │
                    │  - news_items[]  │
                    │  - key_insights[]│
                    │  - sources[]     │
                    └──────────────────┘

Key design: Claude decides which tools to call.
If query is "just show me news" → only get_news is called.
If query mentions "SEC filing"  → query_knowledge_base is called.
No hardcoded pipeline.
```

---

## 5. Multi-Tenant Data Flow

```
HTTP Request: GET /api/reports/
Authorization: Bearer eyJhbGc...
                    │
                    ▼
┌───────────────────────────────────────┐
│         get_current_user()            │
│                                       │
│  1. Extract token from header         │
│  2. jwt.decode(token, JWT_SECRET)     │
│     → { user_id, org_id, role }       │
│  3. db.query(User).filter(            │
│       User.id == user_id              │
│     ).first()                         │
│  4. Return user object                │
│     user.org_id = "uuid-of-org-a"     │
└──────────────────┬────────────────────┘
                   │ current_user injected
                   ▼
┌───────────────────────────────────────┐
│         list_reports()                │
│                                       │
│  db.query(ResearchReport).filter(     │
│    ResearchReport.org_id ==           │
│    current_user.org_id   ← ORG SCOPE │
│  ).all()                              │
│                                       │
│  SQL: SELECT * FROM research_reports  │
│       WHERE org_id = 'uuid-of-org-a'  │
│                                       │
│  Org B's reports are NEVER returned   │
│  even if they know a report UUID      │
└───────────────────────────────────────┘

Proof of isolation:
  Org A admin  → sees only Alpha Capital reports
  Org B admin  → sees only Beta Investments reports
  No shared data, no cross-org leakage
```

---

## 6. API Design

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/signup | None | Create org + admin user |
| POST | /api/auth/login | None | Login, returns JWT |
| POST | /api/auth/join | None | Join org via invite code |
| GET | /api/auth/me | JWT | Current user profile |
| POST | /api/research/query | JWT | Run AI research agent |
| GET | /api/research/history | JWT | Recent queries for org |
| GET | /api/reports/ | JWT | List reports (search, tag filter) |
| GET | /api/reports/{id} | JWT | Get full report with result |
| PATCH | /api/reports/{id} | JWT | Update title or tags |
| DELETE | /api/reports/{id} | JWT | Delete report |
| GET | /api/reports/meta/tags | JWT | All tags used in org |
| GET | /api/watchlist/ | JWT | User's watchlist |
| POST | /api/watchlist/ | JWT | Add to watchlist |
| DELETE | /api/watchlist/{id} | JWT | Remove from watchlist |
| GET | /api/organizations/my-org | JWT | Org info + members |

All endpoints:
- Return `401` if JWT is missing or expired
- Return `403` if role is insufficient
- Return `404` if resource not found or belongs to another org
- Return `400` for validation errors with descriptive messages
- Scope all data queries to `current_user.org_id`
