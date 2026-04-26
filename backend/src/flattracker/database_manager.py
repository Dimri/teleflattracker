import json
import logging
from collections.abc import AsyncGenerator
from typing import Any

import aiosqlite
import pandas as pd

from flattracker.config import DB_PATH
from flattracker.tg_extractor import TGMessage

logger = logging.getLogger(__name__)


CREATE_LISTINGS = """
CREATE TABLE IF NOT EXISTS listings (
    id INTEGER PRIMARY KEY,
    message_id INTEGER,
    bhk TEXT,
    bedroom TEXT,
    sharing INTEGER CHECK (sharing IN (0, 1)),
    gender TEXT,

    address TEXT,

    rent INTEGER,
    total_rent INTEGER,
    deposit INTEGER,
    brokerage INTEGER,

    furnished TEXT,
    restrictions TEXT,

    available_date TEXT,
    contact_detail TEXT,

    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),

    FOREIGN KEY (message_id) REFERENCES messages(id)
);
"""

CREATE_MESSAGES = """
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    raw_message TEXT NOT NULL,
    author TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);
"""


class DatabaseManager:
    LISTINGS_TABLE: str = "listings"
    MESSAGES_TABLE: str = "messages"

    LISTINGS_COLUMNS: list[str] = [
        "message_id",
        "bhk",
        "bedroom",
        "sharing",
        "gender",
        "address",
        "rent",
        "total_rent",
        "deposit",
        "brokerage",
        "furnished",
        "restrictions",
        "available_date",
        "contact_detail",
    ]

    def __init__(self, db_url=f"sqlite+aiosqlite:///{DB_PATH}") -> None:
        self.db_url = db_url

    async def initialize(self) -> None:
        """create tables if they don't exist"""
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("PRAGMA foreign_keys = ON;")
            await db.execute(CREATE_MESSAGES)
            await db.execute(CREATE_LISTINGS)
            await db.commit()

        logger.info("Database initialized")
        print("=" * 50)

    async def get_listings(self) -> pd.DataFrame:
        async with aiosqlite.connect(DB_PATH) as db:
            # get column names
            async with db.execute(f"SELECT * FROM {self.LISTINGS_TABLE} LIMIT 1") as cursor:
                columns = [description[0] for description in cursor.description]

            # fetch all data
            async with db.execute(f"SELECT * FROM {self.LISTINGS_TABLE} ORDER BY created_at DESC") as cursor:
                rows = await cursor.fetchall()

        df = pd.DataFrame(rows, columns=columns)
        return df

    async def insert_record(self, message: TGMessage, listing_data: dict[str, Any]) -> None:
        """store listing data in the database"""
        async with aiosqlite.connect(DB_PATH) as db:
            cursor = await db.execute("INSERT INTO messages (raw_message, author) VALUES (?, ?)", (message.text, message.sender_name))

            message_id = cursor.lastrowid

            query, values = self._build_insert_query(
                {**listing_data, "message_id": message_id},
                self.LISTINGS_COLUMNS,
            )

            await db.execute(query, values)
            await db.commit()

    def _build_insert_query(self, data: dict, allowed_cols: list[str]) -> tuple[str, tuple[Any, ...]]:
        """build insert query for the given data and columns"""
        filtered = {k: data.get(k) for k in allowed_cols if k in data or k == "message_id"}

        # convert restrictions to string list
        filtered["restrictions"] = json.dumps(filtered.get("restrictions", []))

        cols = ", ".join(filtered.keys())
        placeholders = ", ".join(["?"] * len(filtered))

        query = f"INSERT INTO {self.LISTINGS_TABLE} ({cols}) VALUES ({placeholders})"
        values = tuple(filtered.values())
        return query, values


db_manager = DatabaseManager()


async def get_db() -> AsyncGenerator:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        yield db
