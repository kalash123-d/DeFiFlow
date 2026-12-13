
from pydantic import BaseModel, Field


class WalletChallengeRequest(BaseModel):
    address: str = Field(
        min_length=42,
        max_length=42,
        pattern=r"^0x[a-fA-F0-9]{40}$",
    )
    chain_id: int


class WalletChallengeResponse(BaseModel):
    message: str
    nonce: str
    expires_in: int


class WalletVerifyRequest(BaseModel):
    address: str = Field(
        min_length=42,
        max_length=42,
        pattern=r"^0x[a-fA-F0-9]{40}$",
    )
    chain_id: int
    signature: str
    nonce: str


class WalletResponse(BaseModel):
    id: int
    address: str
    network: str
    chain_id: int
    is_primary: bool
