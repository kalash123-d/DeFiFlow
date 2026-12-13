from datetime import datetime, timezone

from eth_account import Account
from eth_account.messages import encode_defunct
from sqlalchemy.exc import IntegrityError

from database.models import Wallet, WalletChallenge
from services.etherscan_service import SUPPORTED_CHAINS


import secrets
from datetime import datetime, timedelta, timezone

from database.models import WalletChallenge


CHALLENGE_EXPIRATION_MINUTES = 5


def create_wallet_challenge(
    db,
    user_id: int,
    address: str,
    chain_id: int,
):
    nonce = secrets.token_urlsafe(32)

    issued_at = datetime.now(timezone.utc)
    expires_at = issued_at + timedelta(
        minutes=CHALLENGE_EXPIRATION_MINUTES
    )

    message = (
        "DeFiFlow Wallet Verification\n\n"
        f"Address: {address}\n"
        f"Chain ID: {chain_id}\n"
        f"Nonce: {nonce}\n"
        f"Issued At: {issued_at.isoformat()}\n"
        f"Expiration Time: {expires_at.isoformat()}\n\n"
        "Sign this message to prove ownership of this wallet. "
        "This signature does not authorize a blockchain transaction."
    )

    challenge = WalletChallenge(
        user_id=user_id,
        address=address.lower(),
        chain_id=chain_id,
        message=message,
        nonce=nonce,
        expires_at=expires_at,
    )

    db.add(challenge)
    db.commit()
    db.refresh(challenge)

    return challenge


def verify_wallet_signature(
    db,
    user_id: int,
    address: str,
    chain_id: int,
    nonce: str,
    signature: str,
):
    # Lock the challenge row to prevent concurrent reuse.
    challenge = (
        db.query(WalletChallenge)
        .filter(
            WalletChallenge.user_id == user_id,
            WalletChallenge.address == address.lower(),
            WalletChallenge.chain_id == chain_id,
            WalletChallenge.nonce == nonce,
            WalletChallenge.used_at.is_(None),
        )
        .with_for_update()
        .first()
    )

    if not challenge:
        raise ValueError("Invalid, missing or already-used challenge")

    # Check expiration.
    now = datetime.now(timezone.utc)

    if challenge.expires_at.tzinfo is None:
        expires_at = challenge.expires_at.replace(tzinfo=timezone.utc)
    else:
        expires_at = challenge.expires_at

    if now >= expires_at:
        raise ValueError("Wallet verification challenge has expired")

    if chain_id not in SUPPORTED_CHAINS:
        raise ValueError("Unsupported blockchain network")

    # Recover the address that signed the exact challenge message.
    try:
        message = encode_defunct(text=challenge.message)

        recovered_address = Account.recover_message(
            message,
            signature=signature,
        )

    except (ValueError, TypeError) as error:
        raise ValueError("Invalid wallet signature") from error

    if recovered_address.lower() != address.lower():
        raise ValueError("Signature does not match the wallet address")

    # Prevent duplicate wallet entries.
    existing_wallet = (
        db.query(Wallet)
        .filter(
            Wallet.user_id == user_id,
            Wallet.address == address.lower(),
            Wallet.chain_id == chain_id,
        )
        .first()
    )

    if existing_wallet:
        raise ValueError("This wallet is already linked to your account")

    # Make the first linked wallet the primary wallet.
    is_primary = (
        db.query(Wallet)
        .filter(Wallet.user_id == user_id)
        .first()
        is None
    )

    wallet = Wallet(
        user_id=user_id,
        address=address.lower(),
        network=SUPPORTED_CHAINS[chain_id],
        chain_id=chain_id,
        is_primary=is_primary,
    )

    # Consume the challenge and save the wallet atomically.
    challenge.used_at = now

    try:
        db.add(wallet)
        db.commit()
        db.refresh(wallet)

    except IntegrityError as error:
        db.rollback()
        raise ValueError("This wallet is already linked to your account") from error

    return wallet



def verify_wallet_signature(
    db,
    user_id: int,
    address: str,
    chain_id: int,
    nonce: str,
    signature: str,
):
    # Lock the challenge row to prevent concurrent reuse.
    challenge = (
        db.query(WalletChallenge)
        .filter(
            WalletChallenge.user_id == user_id,
            WalletChallenge.address == address.lower(),
            WalletChallenge.chain_id == chain_id,
            WalletChallenge.nonce == nonce,
            WalletChallenge.used_at.is_(None),
        )
        .with_for_update()
        .first()
    )

    if not challenge:
        raise ValueError("Invalid, missing or already-used challenge")

    # Check expiration.
    now = datetime.now(timezone.utc)

    if challenge.expires_at.tzinfo is None:
        expires_at = challenge.expires_at.replace(tzinfo=timezone.utc)
    else:
        expires_at = challenge.expires_at

    if now >= expires_at:
        raise ValueError("Wallet verification challenge has expired")

    if chain_id not in SUPPORTED_CHAINS:
        raise ValueError("Unsupported blockchain network")

    # Recover the address that signed the exact challenge message.
    try:
        message = encode_defunct(text=challenge.message)

        recovered_address = Account.recover_message(
            message,
            signature=signature,
        )

    except (ValueError, TypeError) as error:
        raise ValueError("Invalid wallet signature") from error

    if recovered_address.lower() != address.lower():
        raise ValueError("Signature does not match the wallet address")

    # Prevent duplicate wallet entries.
    existing_wallet = (
        db.query(Wallet)
        .filter(
            Wallet.user_id == user_id,
            Wallet.address == address.lower(),
            Wallet.chain_id == chain_id,
        )
        .first()
    )

    if existing_wallet:
        raise ValueError("This wallet is already linked to your account")

    # Make the first linked wallet the primary wallet.
    is_primary = (
        db.query(Wallet)
        .filter(Wallet.user_id == user_id)
        .first()
        is None
    )

    wallet = Wallet(
        user_id=user_id,
        address=address.lower(),
        network=SUPPORTED_CHAINS[chain_id],
        chain_id=chain_id,
        is_primary=is_primary,
    )

    # Consume the challenge and save the wallet atomically.
    challenge.used_at = now

    try:
        db.add(wallet)
        db.commit()
        db.refresh(wallet)

    except IntegrityError as error:
        db.rollback()
        raise ValueError("This wallet is already linked to your account") from error

    return wallet

