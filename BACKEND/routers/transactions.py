
import asyncio
import re

import httpx
from fastapi import APIRouter, HTTPException, Query

from services.etherscan_service import (
    SUPPORTED_CHAINS,
    get_normal_transactions,
    get_erc20_transfers,
)


router = APIRouter(
    prefix="/api/transactions",
    tags=["Transactions"],
)


@router.get("/{wallet_address}")
async def get_wallet_transactions(
    wallet_address: str,
    chain_id: int = Query(...),
    page: int = Query(1, ge=1),
    offset: int = Query(100, ge=1, le=1000),
):
    # Validate Ethereum wallet address
    if not re.fullmatch(r"0x[a-fA-F0-9]{40}", wallet_address):
        raise HTTPException(
            status_code=400,
            detail="Invalid Ethereum wallet address",
        )

    # Validate supported network
    if chain_id not in SUPPORTED_CHAINS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported network. Use Mainnet (1) or Sepolia (11155111).",
        )

    try:
        # Fetch both transaction types concurrently
        normal_transactions, token_transfers = await asyncio.gather(
            get_normal_transactions(
                wallet_address=wallet_address,
                chain_id=chain_id,
                page=page,
                offset=offset,
            ),
            get_erc20_transfers(
                wallet_address=wallet_address,
                chain_id=chain_id,
                page=page,
                offset=offset,
            ),
        )

        return {
            "success": True,
            "wallet_address": wallet_address,
            "chain_id": chain_id,
            "network": SUPPORTED_CHAINS[chain_id],
            "page": page,
            "offset": offset,
            "normal_transactions": normal_transactions,
            "token_transfers": token_transfers,
            "counts": {
                "normal_transactions": len(normal_transactions),
                "token_transfers": len(token_transfers),
            },
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    except RuntimeError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Etherscan API error: {str(error)}",
    )

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to Etherscan. Check your internet connection or try again later.",
        )
