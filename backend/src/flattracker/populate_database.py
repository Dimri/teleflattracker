import asyncio
import logging
import sys

from flattracker.config import GROUP_NAMES
from flattracker.database_manager import DatabaseManager
from flattracker.llm_processor import LLMProcessor
from flattracker.message_processor import MessageProcessor
from flattracker.schema import FlatSchema
from flattracker.tg_extractor import TelegramExtractor

logger = logging.getLogger(__name__)
logging.getLogger("openai").setLevel(logging.ERROR)
logging.getLogger("httpx").setLevel(logging.ERROR)


class Orchestrator:
    def __init__(self) -> None:
        self.telegram_extractor = TelegramExtractor(channel_name=GROUP_NAMES[0])
        self.message_processor = MessageProcessor()
        self.db_manager = DatabaseManager()
        self.llm_processor = LLMProcessor()
        self.schema = FlatSchema

    async def initialize(self) -> None:
        """initialize all components"""
        await self.db_manager.initialize()

    async def process_batch(
        self,
        batch_size: int = 50,
        offset_id: int = 0,
    ) -> None:
        """Process a batch of messages end to end"""
        raw_messages = await self.telegram_extractor.extract_messages(
            limit=batch_size,
            offset_id=offset_id,
        )

        logger.info(f"Extracted {len(raw_messages)} messages from telegram")

        if not raw_messages:
            logger.info("No messages to process!\nExiting...")
            return

        # preprocess messages
        processed_messages = self.message_processor.process(raw_messages)

        logger.info(f"Cleaned {len(processed_messages)} messages")

        # structured data
        if not processed_messages:
            logger.warning("No messages to process after cleaning\nExiting...")
            return

        extracted_data = await self.llm_processor.batch_process(processed_messages, self.schema)

        for data, message in extracted_data:
            if data.get("spam", False):
                logger.info(f"Message {message.id} is marked as spam. Skipping...")
                continue

            # store in database
            await self.db_manager.insert_record(message, data)

    async def run(self, batch_size: int = 10):
        await self.initialize()
        return await self.process_batch(batch_size)


async def main():
    orc = Orchestrator()
    await orc.run(10)


if __name__ == "__main__":
    # logging
    logging.basicConfig(
        level=logging.INFO, format="%(asctime)s - %(name)s:%(lineno)d - %(levelname)s - %(message)s", handlers=[logging.StreamHandler(sys.stdout)]
    )

    # orchestrate
    asyncio.run(main())
