from datetime import datetime, timezone
from typing import Any


job_descriptions: dict[str, dict[str, Any]] = {}


def create_job_description(owner: str, content: dict[str, Any]) -> dict[str, Any]:
    record_id = f"jd-{len(job_descriptions) + 1}"
    record = {
        "id": record_id,
        "owner": owner,
        "status": "draft",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "content": content,
        "generated_description": "",
        "bias_report": [],
    }
    job_descriptions[record_id] = record
    return record


def list_job_descriptions(owner: str) -> list[dict[str, Any]]:
    return [
        record
        for record in job_descriptions.values()
        if record["owner"] == owner
    ]


def get_job_description(record_id: str, owner: str) -> dict[str, Any] | None:
    record = job_descriptions.get(record_id)
    if record is None or record["owner"] != owner:
        return None
    return record


def update_generated_description(
    record_id: str,
    owner: str,
    generated_description: str,
) -> dict[str, Any] | None:
    record = get_job_description(record_id, owner)
    if record is None:
        return None
    record["generated_description"] = generated_description
    record["updated_at"] = datetime.now(timezone.utc).isoformat()
    return record


def update_bias_report(
    record_id: str,
    owner: str,
    bias_report: list[dict[str, Any]],
) -> dict[str, Any] | None:
    record = get_job_description(record_id, owner)
    if record is None:
        return None
    record["bias_report"] = bias_report
    record["updated_at"] = datetime.now(timezone.utc).isoformat()
    return record


def update_generated_description_text(
    record_id: str,
    owner: str,
    generated_description: str,
) -> dict[str, Any] | None:
    return update_generated_description(
        record_id,
        owner,
        generated_description,
    )


def submit_job_description(
    record_id: str,
    owner: str,
) -> dict[str, Any] | None:
    record = get_job_description(record_id, owner)
    if record is None:
        return None
    if record["status"] not in {"draft", "rejected"}:
        return None
    if not record["generated_description"].strip():
        return None
    record["status"] = "submitted"
    record["updated_at"] = datetime.now(timezone.utc).isoformat()
    return record


def list_submitted_job_descriptions() -> list[dict[str, Any]]:
    return [
        record
        for record in job_descriptions.values()
        if record["status"] in {"submitted", "approved", "rejected"}
    ]


def hr_edit_job_description(
    record_id: str,
    generated_description: str,
) -> dict[str, Any] | None:
    record = job_descriptions.get(record_id)
    if record is None or record["status"] != "submitted":
        return None
    record["generated_description"] = generated_description
    record["updated_at"] = datetime.now(timezone.utc).isoformat()
    return record


def decide_job_description(
    record_id: str,
    decision: str,
    comment: str = "",
) -> dict[str, Any] | None:
    record = job_descriptions.get(record_id)
    if record is None or record["status"] != "submitted":
        return None
    if decision not in {"approved", "rejected"}:
        return None
    record["status"] = decision
    record["hr_comment"] = comment
    record["updated_at"] = datetime.now(timezone.utc).isoformat()
    return record


def delete_job_description(record_id: str, owner: str | None = None) -> bool:
    record = job_descriptions.get(record_id)
    if record is None:
        return False
    if owner is not None and record["owner"] != owner:
        return False
    if owner is not None and record["status"] == "submitted":
        return False
    if owner is None and record["status"] == "submitted":
        return False
    del job_descriptions[record_id]
    return True


def get_any_job_description(record_id: str) -> dict[str, Any] | None:
    return job_descriptions.get(record_id)