import json
import os

import httpx
from dotenv import load_dotenv

load_dotenv()


async def validate_flagged_phrase(flag: dict, full_text: str) -> dict:
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise ValueError("OPENROUTER_API_KEY is not configured in backend/.env")

    model = os.getenv("OPENROUTER_MODEL", "openai/gpt-4o-mini")
    prompt = {
        "detected_phrase": flag["detected_phrase"],
        "category": flag["category"],
        "sentence": flag["sentence"],
        "suggested_alternative": flag["suggested_alternative"],
        "full_job_description": full_text,
    }
    system_prompt = """You review potentially biased language for human HR consideration.
Evaluate whether the flagged phrase is actually problematic in its context.
Do not claim that your result proves discrimination.
Return only valid JSON with these keys:
- phrase: string
- is_potentially_biased: boolean
- explanation: string
- suggested_alternative: string
- confidence: number from 0 to 1
Use the provided alternative only if it preserves the intended meaning."""

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "HTTP-Referer": os.getenv("OPENROUTER_HTTP_REFERER", "http://127.0.0.1:5173"),
                "X-Title": "AI-Powered Job Description Writer",
            },
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": json.dumps(prompt)},
                ],
                "temperature": 0.2,
                "response_format": {"type": "json_object"},
                "max_tokens": 500,
            },
        )

    if response.status_code >= 400:
        raise ValueError(
            f"OpenRouter request failed with status {response.status_code}: {response.text}"
        )

    try:
        content = response.json()["choices"][0]["message"]["content"]
        return json.loads(content)
    except (KeyError, IndexError, TypeError, json.JSONDecodeError) as error:
        raise ValueError("OpenRouter returned an unexpected validation format") from error