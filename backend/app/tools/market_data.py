import yfinance as yf
from typing import Optional


def get_stock_data(ticker: str, period: str = "3mo") -> dict:
    """
    Fetches real-time price, key metrics, and historical data for a ticker.
    Called by the AI agent when the query involves stock performance.
    
    Args:
        ticker: Stock symbol e.g. "NVDA"
        period: History window — "1mo", "3mo", "6mo", "1y"
    """
    try:
        stock = yf.Ticker(ticker)
        info  = stock.info
        hist  = stock.history(period=period)

        # Historical prices for the chart (date + close price)
        history = [
            {"date": str(date.date()), "close": round(row["Close"], 2)}
            for date, row in hist.iterrows()
        ]

        return {
            "ticker":      ticker.upper(),
            "name":        info.get("longName", ticker),
            "price":       round(info.get("currentPrice", 0), 2),
            "change_pct":  round(info.get("52WeekChange", 0) * 100, 2),
            "market_cap":  info.get("marketCap", 0),
            "pe_ratio":    round(info.get("trailingPE", 0) or 0, 2),
            "revenue":     info.get("totalRevenue", 0),
            "eps":         round(info.get("trailingEps", 0) or 0, 2),
            "volume":      info.get("volume", 0),
            "sector":      info.get("sector", ""),
            "history":     history,
            "source":      "Yahoo Finance",
        }
    except Exception as e:
        return {"error": str(e), "ticker": ticker, "source": "Yahoo Finance"}
