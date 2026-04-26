import asyncio
import logging
import os
from functools import cached_property

from aiolimiter import AsyncLimiter
from dotenv import load_dotenv
from openai import AsyncOpenAI, RateLimitError
from pydantic import BaseModel
from tqdm import tqdm

from flattracker.tg_extractor import TGMessage

logger = logging.getLogger(__name__)

load_dotenv()


class LLMProcessor:
    def __init__(self) -> None:
        logger.info("Creating OpenAI client")
        self.api_key = os.environ.get("API_KEY", "")
        self.model_name = os.environ.get("MODEL_NAME", "")
        self.base_url = os.environ.get("BASE_URL", "")
        self.rpm_limiter = AsyncLimiter(30, 60)
        self.max_retries = 5

    @cached_property
    def aclient(self) -> AsyncOpenAI:
        return AsyncOpenAI(base_url=self.base_url, api_key=self.api_key)

    async def extract_structured_data(self, message: TGMessage, schema: type["BaseModel"]) -> BaseModel | None:
        """extract structured data from message using LLM"""
        prompt = self._build_prompt(message.text or "")

        for i in range(self.max_retries):
            try:
                async with self.rpm_limiter:
                    output = await self.infer_llm(prompt, schema)

                if output:
                    return output
            except RateLimitError:
                logger.warning("Rate limit error; Retrying...")
                await asyncio.sleep(2 ** (i + 1))
            except Exception as e:
                logger.info(f"Error processing message with LLM: {e}")
                raise

    async def infer_llm(self, prompt: str, schema: type["BaseModel"]) -> BaseModel | None:
        if not self.model_name:
            raise ValueError("Set MODEL_NAME env variable")

        completion = await self.aclient.responses.parse(
            model=self.model_name,
            input=[
                {
                    "role": "system",
                    "content": "Extract structured information from the given message according to the provided schema.",
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            text_format=schema,  # type: ignore
        )
        logger.debug(completion)
        try:
            return completion.output_parsed
        except Exception as e:
            logger.info(f"Exception occured: {e}")
            return None

    def _build_prompt(self, text: str) -> str:
        return f"""
        Extract information from this message:

        Message: {text}
        """

    async def gather_with_progress(self, *coros):
        pbar = tqdm(total=len(coros))

        tasks = [asyncio.create_task(c) for c in coros]

        for t in tasks:
            t.add_done_callback(lambda _: pbar.update())

        results = await asyncio.gather(*tasks, return_exceptions=True)

        pbar.close()

        return results

    async def batch_process(
        self,
        messages: list[TGMessage],
        schema: type["BaseModel"],
    ) -> list[tuple[dict, TGMessage]]:
        """process a batch of messages"""
        final_results: list[tuple[dict, TGMessage]] = []
        tasks = [self.extract_structured_data(message, schema) for message in messages]
        results = await self.gather_with_progress(*tasks)

        for result, msg in zip(results, messages):
            if isinstance(result, BaseException):
                logger.info(f"Error occured: {result}")
            else:
                final_results.append((result.__dict__, msg))

        logger.info(f"Processed {len(results)} messages with LLM")
        return final_results
