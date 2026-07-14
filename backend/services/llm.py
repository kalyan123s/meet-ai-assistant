import os
import asyncio
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise ValueError("GEMINI_API_KEY not set in .env file")

# Initialize the new client
client = genai.Client(api_key=api_key)
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.5-flash") # Note: check current model availability

async def ask_llm(system_prompt: str, user_message: str) -> str:
    return await _ask_gemini(system_prompt, user_message)

async def _ask_gemini(system_prompt: str, user_message: str) -> str:
    max_retries = 4
    retry_delays = [10, 20, 30, 45]

    def _call():
        # New SDK configuration format
        config = types.GenerateContentConfig(
            system_instruction=system_prompt,
            max_output_tokens=800,
            temperature=0.4,
        )
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=user_message,
            config=config,
        )
        return response.text

    last_error = None

    for attempt in range(max_retries):
        try:
            return await asyncio.to_thread(_call)
        except Exception as e:
            last_error = e
            error_str = str(e)
            # Checking for rate limits in the new SDK
            if '429' in error_str or 'RESOURCE_EXHAUSTED' in error_str:
                if attempt < max_retries - 1:
                    wait = retry_delays[attempt]
                    print(f"Rate limited. Retrying in {wait}s... (attempt {attempt + 1}/{max_retries})")
                    await asyncio.sleep(wait)
                    continue
            raise e

    raise last_error