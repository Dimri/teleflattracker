from pydantic import BaseModel, Field


class ListingResponse(BaseModel):
    id: int
    raw_message: str
    author: str | None
    message_id: int
    bhk: str | None
    bedroom: str | None
    sharing: bool
    gender: str | None
    address: str | None
    rent: int | None
    total_rent: int | None
    deposit: int | None
    brokerage: int | None
    furnished: str | None
    restrictions: list[str] = Field(default_factory=list)
    available_date: str | None
    contact_detail: str | None
    created_at: str | None
    updated_at: str | None
