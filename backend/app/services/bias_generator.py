import json
import re
from pathlib import Path


DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "biased_phrases.json"


def load_biased_phrases() -> list[dict]:
    with DATA_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


def extract_sentence(text: str, match_start: int, match_end: int) -> str:
    sentence_start = max(text.rfind(".", 0, match_start), text.rfind("\n", 0, match_start))
    sentence_end_candidates = [
        position
        for position in (
            text.find(".", match_end),
            text.find("\n", match_end),
        )
        if position != -1
    ]
    sentence_end = min(sentence_end_candidates) if sentence_end_candidates else len(text)
    return text[sentence_start + 1:sentence_end].strip()


def detect_biased_phrases(text: str) -> list[dict]:
    candidates: list[dict] = []
    for rule in load_biased_phrases():
        pattern = re.compile(re.escape(rule["phrase"]), re.IGNORECASE)
        for match in pattern.finditer(text):
            candidates.append({
                "start": match.start(),
                "end": match.end(),
                "detected_phrase": text[match.start():match.end()],
                "category": rule["category"],
                "sentence": extract_sentence(text, match.start(), match.end()),
                "suggested_alternative": rule["alternative"],
                "explanation": rule["reason"],
                "severity": rule["severity"],
            })

    matches: list[dict] = []
    previous_end = -1
    for candidate in sorted(
        candidates,
        key=lambda item: (item["start"], -(item["end"] - item["start"])),
    ):
        if candidate["start"] < previous_end:
            continue
        previous_end = candidate["end"]
        matches.append({
            key: value
            for key, value in candidate.items()
            if key not in {"start", "end"}
        })
    return matches