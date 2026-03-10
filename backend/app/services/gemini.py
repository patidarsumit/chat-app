import os
import asyncio
from typing import AsyncGenerator
from dotenv import load_dotenv
from google import genai
from google.genai import types
from google.api_core.exceptions import ResourceExhausted
from app.schemas.chat import ChatMessage

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

MODEL_NAME = "gemini-2.0-flash"
MAX_RETRIES = 3
BASE_DELAY = 50  # seconds - based on the ~47s suggested in error


def build_gemini_history(messages: list[ChatMessage]) -> list[types.Content]:
    """Convert app messages to Gemini SDK Content objects (all except the last message)."""
    history = []
    for msg in messages[:-1]:
        history.append(
            types.Content(
                role="user" if msg.role == "user" else "model",
                parts=[types.Part(text=msg.content)],
            )
        )
    return history


async def get_gemini_reply(messages: list[ChatMessage]) -> str:
    history = build_gemini_history(messages)
    
    for attempt in range(MAX_RETRIES):
        try:
            chat = client.aio.chats.create(model=MODEL_NAME, history=history)
            response = await chat.send_message(messages[-1].content)
            return response.text
        except ResourceExhausted as e:
            if attempt < MAX_RETRIES - 1:
                delay = BASE_DELAY * (2 ** attempt)
                print(f"Rate limited. Retrying in {delay}s (attempt {attempt + 1}/{MAX_RETRIES})")
                await asyncio.sleep(delay)
            else:
                raise Exception(f"Rate limit exceeded after {MAX_RETRIES} retries. Please wait and try again.") from e


async def stream_gemini_reply(messages: list[ChatMessage]) -> AsyncGenerator[str, None]:
    """Yield text chunks from Gemini as they are generated."""
    history = build_gemini_history(messages)
    
    for attempt in range(MAX_RETRIES):
        try:
            chat = client.aio.chats.create(model=MODEL_NAME, history=history)
            stream = await chat.send_message_stream(messages[-1].content)
            async for chunk in stream:
                if chunk.text:
                    yield chunk.text
            return  # Success, exit the retry loop
        except ResourceExhausted as e:
            if attempt < MAX_RETRIES - 1:
                delay = BASE_DELAY * (2 ** attempt)
                yield f"\n[Rate limited. Retrying in {delay}s...]\n"
                await asyncio.sleep(delay)
            else:
                yield f"\n[Error: Rate limit exceeded. Please wait a minute and try again.]\n"
                return
