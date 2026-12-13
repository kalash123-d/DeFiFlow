
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import yfinance as yf
import pandas as pd
from routers.transactions import router as transactions_router
from fastapi import Query
from routers.users import router as users_router
from routers.wallets import router as wallets_router

app = FastAPI(title="DeFiFlow Market Data API")
app.include_router(transactions_router)
app.include_router(users_router)
app.include_router(wallets_router)

# Allow our Next.js frontend to communicate with Python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Supported cryptocurrency symbols
CRYPTO_SYMBOLS = {
    "BTC": "BTC-USD",
    "ETH": "ETH-USD",
    "SOL": "SOL-USD",
    "BNB": "BNB-USD",
}


@app.get("/")
def home():
    return {
        "message": "Welcome to DeFiFlow Market Data API",
        "status": "running"
    }


@app.get("/api/market/price/{symbol}")
def get_crypto_price(symbol: str):
    symbol = symbol.upper()

    if symbol not in CRYPTO_SYMBOLS:
        raise HTTPException(
            status_code=404,
            detail="Cryptocurrency not supported"
        )

    try:
        ticker = yf.Ticker(CRYPTO_SYMBOLS[symbol])

        history = ticker.history(
            period="1d",
            interval="1m"
        )

        if history.empty:
            raise HTTPException(
                status_code=503,
                detail="No market data currently available"
            )

        latest = history.iloc[-1]

        return {
            "symbol": symbol,
            "price": round(float(latest["Close"]), 4),
            "open": round(float(latest["Open"]), 4),
            "high": round(float(latest["High"]), 4),
            "low": round(float(latest["Low"]), 4),
            "volume": float(latest["Volume"]),
            "timestamp": history.index[-1].isoformat(),
            "source": "Yahoo Finance via yfinance"
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Market data error: {str(error)}"
        )


@app.get("/api/market/prices")
def get_all_crypto_prices():
    results = {}

    for symbol, ticker_symbol in CRYPTO_SYMBOLS.items():
        try:
            ticker = yf.Ticker(ticker_symbol)

            history = ticker.history(
                period="1d",
                interval="1m"
            )

            if history.empty:
                results[symbol] = {
                    "status": "unavailable"
                }
                continue

            latest = history.iloc[-1]

            results[symbol] = {
                "status": "success",
                "price": round(float(latest["Close"]), 4),
                "open": round(float(latest["Open"]), 4),
                "high": round(float(latest["High"]), 4),
                "low": round(float(latest["Low"]), 4),
                "volume": float(latest["Volume"]),
                "timestamp": history.index[-1].isoformat()
            }

        except Exception as error:
            results[symbol] = {
                "status": "error",
                "message": str(error)
            }

    return {
        "source": "Yahoo Finance via yfinance",
        "data": results
    }


@app.get("/api/market/history")
def get_portfolio_history(
    period: str = Query(default="7D")
):
    # Validate the requested chart period
    if period not in ["7D", "1M", "1Y"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid period. Use 7D, 1M or 1Y."
        )

    # Historical portfolio holdings (illustrative)
    balances = {
        "BTC": 0.125,
        "ETH": 2.5,
        "SOL": 25
    }

    symbols = {
        "BTC": "BTC-USD",
        "ETH": "ETH-USD",
        "SOL": "SOL-USD"
    }

    # Select Yahoo Finance history settings
    if period == "7D":
        history_period = "1mo"
        interval = "1d"
    elif period == "1M":
        history_period = "1mo"
        interval = "1d"
    else:
        history_period = "1y"
        interval = "1wk"

    try:
        price_series = {}

        # Fetch historical closing prices
        for symbol, ticker_symbol in symbols.items():
            ticker = yf.Ticker(ticker_symbol)

            history = ticker.history(
                period=history_period,
                interval=interval
            )

            if history.empty or "Close" not in history:
                raise HTTPException(
                    status_code=503,
                    detail=f"Historical data unavailable for {symbol}"
                )

            price_series[symbol] = history["Close"]

        # Combine prices using their matching dates
        prices = pd.concat(price_series, axis=1).dropna()

        # Keep only the latest 7 daily observations for 7D
        if period == "7D":
            prices = prices.tail(7)

        if prices.empty:
            raise HTTPException(
                status_code=503,
                detail="No historical portfolio data available"
            )

        # Calculate portfolio value for each date
        chart_data = []

        for date, row in prices.iterrows():
            portfolio_value = (
                float(row["BTC"]) * balances["BTC"]
                + float(row["ETH"]) * balances["ETH"]
                + float(row["SOL"]) * balances["SOL"]
                + 3000  # Illustrative USDC balance at $1
            )

            chart_data.append({
                "date": date.strftime("%Y-%m-%d"),
                "value": round(portfolio_value, 2)
            })

        return {
            "success": True,
            "source": "Yahoo Finance via yfinance",
            "period": period,
            "currency": "USD",
            "holdings_basis": "Illustrative fixed balances",
            "currentValue": chart_data[-1]["value"],
            "data": chart_data
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Historical market data error: {str(error)}"
        )


