from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class FlatSchema(BaseModel):
    bhk: Literal["1", "2", "2.5", "3", "4"] = Field(..., description="number of BHK available as a whole)")
    bedroom: Literal["master", "non-master", "hall"] = Field(..., description="what kind of space is available for rent?")
    sharing: bool = Field(
        ...,
        description="Check if the room that is available is being shared. True if shared; False if not",
    )
    gender: Literal["male", "female", "family", "any"] = Field(
        "any",
        description="Who the accommodation is suitable for: male occupant, female occupant, or a family. (default: any)",
    )
    address: str = Field(..., description="address of the flat, locality or society")
    rent: int = Field(..., description="rent of the available space")
    total_rent: int = Field(..., description="total rent of the flat")
    deposit: int = Field(..., description="security deposit of the flat")
    restrictions: list[str] = Field(
        ...,
        description="what are the restrictions when using flat. You can use the following:\n"
        "- 'no smoking': places that restrict smoking or drugs\n"
        "- 'no drinking': places which restrict alcohol drinking\n"
        "- 'no nonveg': places that want only veg or restrict non vegetarian food\n"
        "- 'no boys': places that restrict boys to come\n"
        "- 'no couple': places that restrict couples to live together\n"
        "- 'no muslims': places that restrict muslim tenants\n"
        "- 'no restrictions': places that have no restrictions or nothing is mentioned\n"
        "Mention if it is something else in similar fashion",
    )
    furnished: Literal["furnished", "semi-furnished", "unfurnished"] = Field(..., description="Furnishing of the flat")
    brokerage: int = Field(
        0,
        description="The amount of brokerage needs to be given. (default: 0)",
    )
    available_date: str = Field(
        ...,
        description="date/time period from which the flat is availabe. If it is a date, write as day month year format (dd-mm-yyyy). "
        "Some example cases: "
        f"immediate = current day {datetime.now().strftime('%d-%m-%Y')} "
        "1 march = '01-03-2026'",
    )
    contact_detail: str = Field("DM", description="phone number(s) / or 'DM' if direct message is asked on telegram (default: DM)")
    spam: bool = Field(
        False,
        description="Check if the message is related to renting flats or not, if its related then value is false, else true.",
    )
