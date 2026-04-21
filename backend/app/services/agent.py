import asyncio
import json
import anthropic
from app.core.config import settings
from app.tools.market_data import get_stock_data
from app.tools.news import get_news
from app.tools.knowledge_base import query_knowledge_base

client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)

# ── Tool definitions sent to Claude ──────────────────
# Claude reads these and decides WHICH ones to call based on the query.
# This is what makes it an agent — not a hardcoded pipeline.

TOOL_DEFINITIONS = [
    {
        "name": "get_stock_data",
        "description": (
            "Fetch real-time stock price, financial metrics (P/E, market cap, EPS, revenue), "
            "and historical price data for a given ticker. Use when the query asks about "
            "stock performance, price, valuation, or financial metrics."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "ticker": {
                    "type": "string",
                    "description": "Stock ticker symbol e.g. NVDA, TSLA, AAPL",
                },
                "period": {
                    "type": "string",
                    "enum": ["1mo", "3mo", "6mo", "1y"],
                    "description": "Historical data window. Default 3mo.",
                },
            },
            "required": ["ticker"],
        },
    },
    {
        "name": "get_news",
        "description": (
            "Fetch recent news articles and sentiment analysis for a company. "
            "Use when the query asks about news, recent events, sentiment, or market perception."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "company": {
                    "type": "string",
                    "description": "Company name or ticker e.g. 'NVIDIA' or 'NVDA'",
                },
                "days": {
                    "type": "integer",
                    "description": "How many days back to search. Default 30.",
                },
            },
            "required": ["company"],
        },
    },
    {
        "name": "query_knowledge_base",
        "description": (
            "Search SEC filings, 10-K reports, and earnings transcripts for a company. "
            "Use when the query asks about fundamentals, filings, earnings details, "
            "gross margin, operating income, or information not available via market data."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Natural language question to search for",
                },
                "company": {
                    "type": "string",
                    "description": "Filter results to a specific company (optional)",
                },
            },
            "required": ["query"],
        },
    },
]

# ── Tool executor ─────────────────────────────────────

def execute_tool(tool_name: str, tool_input: dict) -> str:
    """Runs the actual Python function for a given tool name."""
    if tool_name == "get_stock_data":
        result = get_stock_data(**tool_input)
    elif tool_name == "get_news":
        result = get_news(**tool_input)
    elif tool_name == "query_knowledge_base":
        result = query_knowledge_base(**tool_input)
    else:
        result = {"error": f"Unknown tool: {tool_name}"}
    return json.dumps(result)


# ── Agent loop ────────────────────────────────────────

def run_research_agent(query: str) -> dict:
    """
    The core agentic loop:
    1. Send the user query + tool definitions to Claude
    2. Claude responds with tool_use blocks (which tools to call + inputs)
    3. We execute the tools and send results back
    4. Claude synthesizes everything into structured JSON output
    5. Return the parsed structured report

    This loop continues until Claude stops calling tools (stop_reason = "end_turn").
    """

    messages = [{"role": "user", "content": query}]

    system_prompt = """You are an expert financial research analyst AI.

When given a research query, you must:
1. Analyze what data is needed (stock prices? news? SEC filings?)
2. Call only the tools that are relevant — do NOT call all tools for every query
3. After gathering data, synthesize it into a structured JSON report

Your final response (after all tool calls) MUST be valid JSON with this exact structure:
{
  "title": "Short descriptive title for this research",
  "summary": "2-3 sentence executive summary",
  "companies": [
    {
      "ticker": "NVDA",
      "name": "NVIDIA Corporation",
      "price": 875.39,
      "change_pct": 12.5,
      "market_cap": 2150000000000,
      "pe_ratio": 65.2,
      "revenue": 60900000000,
      "eps": 11.93
    }
  ],
  "news_items": [
    {
      "title": "Article title",
      "source": "Reuters",
      "url": "https://...",
      "published_at": "2024-01-15T10:00:00Z",
      "sentiment": "positive",
      "summary": "Brief summary of the article"
    }
  ],
  "key_insights": ["Insight 1", "Insight 2", "Insight 3"],
  "risk_assessment": "Paragraph describing key risks",
  "sources": [
    {"label": "Yahoo Finance", "url": null},
    {"label": "NewsAPI", "url": null}
  ]
}

Only include sections that are relevant to the query.
If no stock data was fetched, return an empty companies array.
If no news was fetched, return an empty news_items array.
Always attribute sources accurately."""

    # Agentic loop — runs until Claude stops using tools
    while True:
        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=4096,
            system=system_prompt,
            tools=TOOL_DEFINITIONS,
            messages=messages,
        )

        # Add Claude's response to the conversation history
        messages.append({"role": "assistant", "content": response.content})

        # If Claude is done — extract and parse the final JSON
        if response.stop_reason == "end_turn":
            for block in response.content:
                if hasattr(block, "text"):
                    text = block.text.strip()
                    # Strip markdown code fences if Claude wrapped JSON in them
                    if text.startswith("```"):
                        text = text.split("```")[1]
                        if text.startswith("json"):
                            text = text[4:]
                    return json.loads(text.strip())
            return {"error": "No text response from agent"}

        # Claude wants to use tools — execute them all, then loop back
        if response.stop_reason == "tool_use":
            tool_results = []
            for block in response.content:
                if block.type == "tool_use":
                    print(f"[Agent] Calling tool: {block.name} with {block.input}")
                    result = execute_tool(block.name, block.input)
                    tool_results.append({
                        "type":        "tool_result",
                        "tool_use_id": block.id,
                        "content":     result,
                    })

            # Send tool results back to Claude for the next iteration
            messages.append({"role": "user", "content": tool_results})
