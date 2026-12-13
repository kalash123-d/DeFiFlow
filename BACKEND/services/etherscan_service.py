
import os
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv


# Load the backend .env file
BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

ETHERSCAN_API_KEY = os.getenv("ETHERSCAN_API_KEY")

ETHERSCAN_BASE_URL = "https://api.etherscan.io/v2/api"

SUPPORTED_CHAINS = {
    1: "Ethereum Mainnet",
    11155111: "Sepolia",
}


async def fetch_etherscan_data(
    action: str,
    wallet_address: str,
    chain_id: int,
    page: int = 1,
    offset: int = 100,
) -> list[dict[str, Any]]:

    if not ETHERSCAN_API_KEY:
        raise RuntimeError("ETHERSCAN_API_KEY is missing from the .env file")

    if chain_id not in SUPPORTED_CHAINS:
        raise ValueError(f"Unsupported chain ID: {chain_id}")

    if action not in {"txlist", "tokentx"}:
        raise ValueError("Unsupported Etherscan action")

    if page < 1 or not 1 <= offset <= 1000:
        raise ValueError("Invalid pagination parameters")

    params = {
        "chainid": chain_id,
        "module": "account",
        "action": action,
        "address": wallet_address,
        "startblock": 0,
        "endblock": 99999999,
        "page": page,
        "offset": offset,
        "sort": "desc",
        "apikey": ETHERSCAN_API_KEY,
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.get(
            ETHERSCAN_BASE_URL,
            params=params,
        )
        response.raise_for_status()
        data = response.json()

    
    status = str(data.get("status", ""))
    message = str(data.get("message", ""))
    result = data.get("result", [])

    if status == "1":
        if isinstance(result, list):
            return result

        raise RuntimeError("Unexpected response from Etherscan")

    # No transaction history is a valid result, not an API failure.
    if (
        "no transactions found" in message.lower()
        or "no transactions found" in str(result).lower()
    ):
        return []

    raise RuntimeError(
        f"Etherscan API error: {message} - {result}"
    )



async def get_normal_transactions(
    wallet_address: str,
    chain_id: int,
    page: int = 1,
    offset: int = 100,
) -> list[dict[str, Any]]:

    return await fetch_etherscan_data(
        action="txlist",
        wallet_address=wallet_address,
        chain_id=chain_id,
        page=page,
        offset=offset,
    )


async def get_erc20_transfers(
    wallet_address: str,
    chain_id: int,
    page: int = 1,
    offset: int = 100,
) -> list[dict[str, Any]]:

    return await fetch_etherscan_data(
        action="tokentx",
        wallet_address=wallet_address,
        chain_id=chain_id,
        page=page,
        offset=offset,
    )
