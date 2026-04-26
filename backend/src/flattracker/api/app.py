import json
import logging

import aiosqlite
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from flattracker.api.models import ListingResponse
from flattracker.database_manager import get_db

logger = logging.getLogger(__name__)


app = FastAPI()


# enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get(
    "/listings",
    response_model=list[ListingResponse],
    summary="Get all flat listings",
)
async def get_listings(db: aiosqlite.Connection = Depends(get_db)):
    async with db.execute(
        """
        SELECT
            l.*,
            m.raw_message,
            m.author
        FROM listings l
        LEFT JOIN messages m ON l.message_id = m.id
        ORDER BY l.created_at DESC;
        """
    ) as cursor:
        rows = await cursor.fetchall()

    result = [dict(row) for row in rows]

    # convert restrictions from string to list
    for item in result:
        item["restrictions"] = json.loads(item.get("restrictions", "[]"))

    return result


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
