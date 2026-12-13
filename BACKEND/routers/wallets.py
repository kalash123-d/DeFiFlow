
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.connection import get_db
from database.models import User
from dependencies.auth import get_current_user
from schemas.wallet import (
    WalletChallengeRequest,
    WalletChallengeResponse,
    WalletVerifyRequest,
    WalletResponse,
)
from services.wallet_service import  (
    create_wallet_challenge,
    verify_wallet_signature,)
from services.etherscan_service import SUPPORTED_CHAINS


router = APIRouter(
    prefix="/api/wallets",
    tags=["Wallets"],
)


@router.post(
    "/challenge",
    response_model=WalletChallengeResponse,
)
def request_wallet_challenge(
    request: WalletChallengeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if request.chain_id not in SUPPORTED_CHAINS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported blockchain network",
        )

    challenge = create_wallet_challenge(
        db=db,
        user_id=current_user.id,
        address=request.address,
        chain_id=request.chain_id,
    )

    return {
        "message": challenge.message,
        "nonce": challenge.nonce,
        "expires_in": 300,
    }

@router.post(
    "/verify",
    response_model=WalletResponse,
)
def verify_wallet(
    request: WalletVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        wallet = verify_wallet_signature(
            db=db,
            user_id=current_user.id,
            address=request.address,
            chain_id=request.chain_id,
            nonce=request.nonce,
            signature=request.signature,
        )

        return wallet

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

