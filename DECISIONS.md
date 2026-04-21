# Technical Decisions

## Which option did you choose and why?

**Option A — Investment Research Dashboard.**

I chose this because it has a richer AI integration story: the agent needs to decide between
structurally different tools (real-time market data vs. news vs. semantic document search),
which makes the tool-calling logic genuinely conditional rather than always calling everything.
The structured UI output (cards, charts, sentiment badges) is also more demonstrable in an
interview than a pricing approval workflow.

---

## Why this tech stack?

| Layer | Choice | Alternatives considered | Reason |
|-------|--------|------------------------|--------|
| Frontend | Next.js 14 (App Router) | Vite + React, Vue | App Router gives layout nesting and server components for free. Familiar ecosystem. |
| Backend | FastAPI (Python) | Node/Express, Django | Python is the natural home for AI/ML work. FastAPI has Pydantic validation and async support built in. Dependency injection pattern is clean for auth middleware. |
| Database | PostgreSQL | MongoDB, Supabase | Relational model fits the data well (users belong to orgs, reports belong to users). ARRAY type for tags avoids a join table. JSON column for report results avoids schema migration every time the AI output shape changes. |
| AI | Claude API (tool-use) | OpenAI function calling | Claude's tool-use API is well-documented and the system prompt handles structured JSON output reliably. The same agent loop works with OpenAI by swapping the client. |
| Vector store | ChromaDB | Pinecone, Weaviate, FAISS | ChromaDB runs locally with no external service, free tier, and has a simple Python API. Suitable for the 3–5 document knowledge base required. |
| State management | Zustand | Redux, Context API | Zustand has minimal boilerplate for a simple auth store. The persist middleware handles localStorage sync automatically. |

---

## How did you approach multi-tenancy?

**Pattern: shared schema with `org_id` column + middleware enforcement.**

Every table that holds tenant-specific data (`research_reports`, `watchlist_items`) has an
`org_id` foreign key. The JWT embeds both `user_id` and `org_id` so the tenant is known
without an extra DB lookup on every request.

The `get_current_user()` FastAPI dependency is injected into every protected route. It
decodes the JWT and returns the full user object including `org_id`. Every service function
takes `current_user.org_id` as a parameter and scopes its queries accordingly:

```python
db.query(ResearchReport).filter(
    ResearchReport.org_id == current_user.org_id
).all()
```

**Why not schema-per-tenant?** Schema-per-tenant is more robust for enterprise isolation but
adds significant operational complexity (migrations across N schemas, connection pooling).
For a 5-day project the `org_id` column approach implements the pattern correctly and is
easy to explain and verify.

**Why not row-level security (Postgres RLS)?** RLS would add another layer of protection but
requires careful Postgres policy management. The application-level `org_id` filter is
sufficient and transparent — you can read any query and immediately see the tenant scope.

---

## How did you design the AI integration?

**Goal: a real agent, not a chatbot wrapper.**

The key design decision was to define tools as Python functions with JSON schemas, let Claude
decide which ones to invoke, and build an agentic loop that continues until `stop_reason ==
"end_turn"`. This means:

- If the query is "just show me Tesla news" → Claude calls only `get_news`. `get_stock_data`
  is never called.
- If the query mentions "SEC filing" or "gross margin" → Claude calls `query_knowledge_base`.
- Multi-company queries trigger parallel tool calls in Claude's response.

**Structured output** is enforced through the system prompt which specifies an exact JSON
schema. The synthesizer step strips markdown fences and parses the JSON, then the frontend
renders it as typed components — never raw text.

**Sentiment analysis** uses a keyword classifier rather than a dedicated NLP model. This was
a deliberate trade-off: a proper model (e.g. FinBERT) would be more accurate but adds a
large dependency and latency. The keyword approach is transparent and good enough for demo
purposes. I noted this in the known limitations.

**Source attribution** is explicit: every tool returns a `source` field, and the system
prompt instructs Claude to populate `result.sources` with exactly which APIs were used.

---

## What trade-offs did you make given the 5-day timeline?

| Trade-off | Decision | What I'd do with more time |
|-----------|----------|---------------------------|
| Sentiment analysis | Keyword classifier | Use FinBERT or a lightweight sentiment model |
| Real-time streaming | Synchronous response | Add SSE streaming so results appear progressively |
| Test coverage | No automated tests | Unit tests for agent loop, integration tests for auth endpoints |
| SEC filing corpus | 3 hand-written sample documents | Ingest real 10-K filings via SEC EDGAR API |
| Caching | No caching | Redis cache for repeated ticker queries (1-min TTL) |
| Error observability | Console logging | Structured logging + Sentry integration |
| Mobile UI | Desktop-first | Full responsive layout with mobile nav |
| Export | Not implemented | PDF export of reports via puppeteer or WeasyPrint |

---

## What would you improve with 2 more weeks?

1. **Real-time streaming** — Stream the AI response token-by-token via SSE so the user sees
   results as they generate rather than waiting for the full response.

2. **Proper test suite** — Unit tests for `run_research_agent()` with mocked tool calls,
   integration tests for all API endpoints using pytest + httpx TestClient.

3. **SEC EDGAR ingestion pipeline** — Replace sample documents with a script that fetches
   real 10-K/10-Q filings from SEC EDGAR for a configurable list of tickers.

4. **Redis caching** — Cache market data responses for 1 minute and news for 15 minutes to
   reduce API calls and improve response time for repeated queries.

5. **CI/CD pipeline** — GitHub Actions: lint (ruff + eslint) → test → build Docker images →
   push to ECR → deploy to ECS or Railway.

6. **Role-based UI differences** — Admin users see the invite code and org member list.
   Analyst users see a simplified dashboard without admin controls. Currently both roles see
   the same UI.

---

## What was the hardest part and how did you solve it?

**Hardest part: getting Claude to reliably return valid structured JSON.**

Early in development, Claude would sometimes wrap the JSON in markdown fences (` ```json `),
add a preamble paragraph before the JSON, or return a partially valid structure when the
tool results were large.

**Solution: three layers of robustness.**

1. The system prompt is explicit: *"Your final response MUST be valid JSON with this exact
   structure"* and shows the full schema with field names and types.

2. The parser strips markdown fences before `json.loads()`:
   ```python
   if text.startswith("```"):
       text = text.split("```")[1]
       if text.startswith("json"):
           text = text[4:]
   ```

3. The frontend handles missing fields gracefully — every section (`companies`,
   `news_items`, `key_insights`) checks `?.length > 0` before rendering, so a partial
   response still displays correctly rather than crashing.
