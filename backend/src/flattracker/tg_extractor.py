import logging
import os
from dataclasses import dataclass
from datetime import datetime

from dotenv import load_dotenv
from telethon import TelegramClient

logger = logging.getLogger(__name__)
logging.getLogger("telethon").setLevel(logging.ERROR)

load_dotenv()


@dataclass
class TGMessage:
    id: int
    date: datetime
    text: str
    sender_name: str | None = None


class TelegramExtractor:
    def __init__(
        self,
        channel_name: str,
    ) -> None:
        self.channel_name = channel_name

    async def extract_messages(self, limit: int = 10, offset_id: int = 0) -> list[TGMessage]:
        results: list[TGMessage] = []

        try:
            async with TelegramClient(
                "test",
                api_hash=os.getenv("TG_API_HASH", ""),
                api_id=os.getenv("TG_API_ID"),  # type: ignore
            ) as client:
                channel_info = await client.get_entity(self.channel_name)
                messages = await client.get_messages(channel_info, limit=limit, offset_id=offset_id)
        except Exception as e:
            logger.error(f"Error extracting messages: {e}")
            raise

        for message in messages:
            if message.message:
                result = TGMessage(
                    id=message.id,
                    date=message.date,
                    text=message.message,
                )
                if hasattr(message.sender, "first_name"):
                    first_name = message.sender.first_name
                if hasattr(message.sender, "last_name"):
                    last_name = message.sender.last_name

                result.sender_name = self.get_sender_name(first_name, last_name)

                results.append(result)
        return results

    def get_sender_name(self, first_name: str | None, last_name: str | None) -> str | None:
        if first_name and last_name:
            return f"{first_name} {last_name}"
        elif first_name:
            return first_name
        elif last_name:
            return last_name
        else:
            return None
