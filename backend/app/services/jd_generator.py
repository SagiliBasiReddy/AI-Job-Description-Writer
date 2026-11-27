import os

import httpx
from dotenv import load_dotenv

from app.prompts.prompts import JD_GENERATION_SYSTEM_PROMPT

load_dotenv()


async def generate_job_description(requirements: dict) -> str:
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise ValueError(
            "OPENROUTER_API_KEY is not configured in backend/.env"
        )

    model = os.getenv("OPENROUTER_MODEL", "openai/gpt-4o-mini")
    response_payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": JD_GENERATION_SYSTEM_PROMPT},
            {
                "role": "user",
                "content": (
                    "Create the job description from these requirements:\n"
                    + "\n".join(f"{key}: {value}" for key, value in requirements.items())
                ),
            },
        ],
        "temperature": 0.3,
        "max_tokens": 1400,
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "HTTP-Referer": os.getenv(
                    "OPENROUTER_HTTP_REFERER",
                    "http://127.0.0.1:5173",
                ),
                "X-Title": "AI-Powered Job Description Writer",
            },
            json=response_payload,
        )

    if response.status_code >= 400:
        raise ValueError(
            f"OpenRouter request failed with status {response.status_code}: {response.text}"
        )

    data = response.json()
    try:
        return data["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, TypeError):
        raise ValueError("OpenRouter returned an unexpected response format")