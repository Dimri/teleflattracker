import logging
from copy import copy

import emoji

from flattracker.tg_extractor import TGMessage

logger = logging.getLogger(__name__)


class MessageProcessor:
    def preprocess_message(self, message: TGMessage) -> TGMessage:
        """clean and normalize a single message"""
        processed = copy(message)
        processed.text = self._clean_text(processed.text)
        return processed

    def _clean_text(self, text: str) -> str:
        """clean message text"""
        # remove nbsp with regular space
        text = text.replace("\xa0", " ")
        # remove emojis and strip whitespaces at the ends
        return emoji.replace_emoji(text, "").strip()

    def process(self, messages: list[TGMessage]) -> list[TGMessage]:
        """Preprocess messages"""
        # deduplicate messages
        messages = list({d.text: d for d in messages}.values())
        # preprocess
        processed_messages = [self.preprocess_message(msg) for msg in messages]
        return processed_messages
