
import hashlib
import hmac
import os
import secrets

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.responses import Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

from app.storage import (
    create_job_description,
    get_job_description,
    list_job_descriptions,
    update_generated_description,
    update_bias_report,
    update_generated_description_text,
    submit_job_description,
    list_submitted_job_descriptions,
    hr_edit_job_description,
    decide_job_description,
    delete_job_description,
    get_any_job_description,
)
from app.services.jd_generator import generate_job_description
from app.services.bias_generator import detect_biased_phrases
from app.services.llm_validator import validate_flagged_phrase
from app.services.pdf_generator import generate_pdf

app = FastAPI(
    title="AI-Powered Job Description Writer",
    description="AI-assisted job description generation and bias detection system",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LoginRequest(BaseModel):
    username: str
    password: str


class JobRequirements(BaseModel):
    job_title: str
    department: str
    location: str
    job_overview: str
    key_responsibilities: str
    technical_skills: str
    soft_skills: str
    educational_qualifications: str
    required_experience: str
    employment_type: str
    work_mode: str
    preferred_skills: str = ""
    salary_range: str = ""
    additional_requirements: str = ""


class EditableDescription(BaseModel):
    generated_description: str


class HRDecision(BaseModel):
    decision: str
    comment: str = ""


DEMO_USERS = {
    "manager": {
        "password_hash": "436327d6a662df3ad4177d120fec7e2af1d2139431a9dd1f19f80cd434396227",
        "role": "manager",
        "name": "Hiring Manager",
    },
    "hr": {
        "password_hash": "86406a3467be20da790e357fdcfacc9ec0d42271fbe9123d731dda0457603f86",
        "role": "hr",
        "name": "HR Administrator",
    },
}
SESSIONS: dict[str, dict[str, str]] = {}
security = HTTPBearer()


def hash_password(username: str, password: str) -> str:
    salt = ("job-description-" + username).encode()
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120000).hex()


def require_role(role: str):
    def role_dependency(
        credentials: HTTPAuthorizationCredentials = Depends(security),
    ):
        session = SESSIONS.get(credentials.credentials)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired session",
            )
        if session["role"] != role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource",
            )
        return session

    return role_dependency


@app.post("/auth/login")
def login(request: LoginRequest):
    user = DEMO_USERS.get(request.username)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    password_hash = hash_password(request.username, request.password)
    if not hmac.compare_digest(password_hash, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    token = secrets.token_urlsafe(32)
    SESSIONS[token] = {
        "username": request.username,
        "role": user["role"],
        "name": user["name"],
    }
    return {
        "access_token": token,
        "role": user["role"],
        "name": user["name"],
    }


@app.get("/auth/me")
def current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    session = SESSIONS.get(credentials.credentials)
    if session is None:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return session


@app.post("/auth/logout")
def logout(credentials: HTTPAuthorizationCredentials = Depends(security)):
    SESSIONS.pop(credentials.credentials, None)
    return {"message": "Logged out"}


@app.post("/job-descriptions")
def create_draft(
    requirements: JobRequirements,
    session: dict[str, str] = Depends(require_role("manager")),
):
    return create_job_description(
        owner=session["username"],
        content=requirements.model_dump(),
    )


@app.get("/job-descriptions/mine")
def my_job_descriptions(
    session: dict[str, str] = Depends(require_role("manager")),
):
    return list_job_descriptions(session["username"])


@app.post("/job-descriptions/{record_id}/generate")
async def generate_draft(
    record_id: str,
    session: dict[str, str] = Depends(require_role("manager")),
):
    record = get_job_description(record_id, session["username"])
    if record is None:
        raise HTTPException(status_code=404, detail="Job description draft not found")

    try:
        generated = await generate_job_description(record["content"])
    except ValueError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    return update_generated_description(
        record_id,
        session["username"],
        generated,
    )


@app.post("/job-descriptions/{record_id}/bias-check")
async def check_bias(
    record_id: str,
    session: dict[str, str] = Depends(require_role("manager")),
):
    record = get_job_description(record_id, session["username"])
    if record is None:
        raise HTTPException(status_code=404, detail="Job description draft not found")

    report = detect_biased_phrases(record["generated_description"])
    if report and os.getenv("OPENROUTER_API_KEY"):
        for flag in report:
            try:
                validation = await validate_flagged_phrase(
                    flag,
                    record["generated_description"],
                )
                flag.update({
                    "is_potentially_biased": validation.get("is_potentially_biased"),
                    "contextual_explanation": validation.get("explanation"),
                    "suggested_alternative": validation.get(
                        "suggested_alternative",
                        flag["suggested_alternative"],
                    ),
                    "confidence": validation.get("confidence"),
                })
            except ValueError as error:
                flag["validation_error"] = str(error)
    return update_bias_report(record_id, session["username"], report)


@app.put("/job-descriptions/{record_id}/description")
def save_generated_description(
    record_id: str,
    payload: EditableDescription,
    session: dict[str, str] = Depends(require_role("manager")),
):
    record = update_generated_description_text(
        record_id,
        session["username"],
        payload.generated_description,
    )
    if record is None:
        raise HTTPException(status_code=404, detail="Job description draft not found")
    return record


@app.post("/job-descriptions/{record_id}/submit")
def submit_draft(
    record_id: str,
    session: dict[str, str] = Depends(require_role("manager")),
):
    record = submit_job_description(record_id, session["username"])
    if record is None:
        raise HTTPException(
            status_code=400,
            detail="A generated job description is required before submission",
        )
    return record


@app.get("/hr/job-descriptions")
def hr_job_descriptions(
    session: dict[str, str] = Depends(require_role("hr")),
):
    return list_submitted_job_descriptions()


@app.put("/hr/job-descriptions/{record_id}")
def hr_edit_draft(
    record_id: str,
    payload: EditableDescription,
    session: dict[str, str] = Depends(require_role("hr")),
):
    record = hr_edit_job_description(record_id, payload.generated_description)
    if record is None:
        raise HTTPException(status_code=404, detail="Submitted job description not found")
    return record


@app.post("/hr/job-descriptions/{record_id}/decision")
def hr_decision(
    record_id: str,
    payload: HRDecision,
    session: dict[str, str] = Depends(require_role("hr")),
):
    record = decide_job_description(record_id, payload.decision, payload.comment)
    if record is None:
        raise HTTPException(
            status_code=400,
            detail="Decision must be approved or rejected, and the draft must be submitted",
        )
    return record


@app.delete("/job-descriptions/{record_id}")
def delete_manager_draft(
    record_id: str,
    session: dict[str, str] = Depends(require_role("manager")),
):
    if not delete_job_description(record_id, session["username"]):
        raise HTTPException(
            status_code=400,
            detail="Only an owned draft can be deleted",
        )
    return {"message": "Job description deleted"}


@app.delete("/hr/job-descriptions/{record_id}")
def delete_hr_record(
    record_id: str,
    session: dict[str, str] = Depends(require_role("hr")),
):
    if not delete_job_description(record_id):
        raise HTTPException(
            status_code=400,
            detail="Submitted records cannot be deleted",
        )
    return {"message": "Job description deleted"}


@app.get("/job-descriptions/{record_id}/pdf")
def download_approved_pdf(
    record_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    session = SESSIONS.get(credentials.credentials)
    if session is None:
        raise HTTPException(status_code=401, detail="Invalid or expired session")

    record = get_any_job_description(record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Job description not found")
    if record["status"] != "approved":
        raise HTTPException(status_code=400, detail="PDFs are available only for approved job descriptions")
    if session["role"] == "manager" and record["owner"] != session["username"]:
        raise HTTPException(status_code=403, detail="You cannot download another manager's job description")

    pdf_bytes = generate_pdf(record)
    safe_title = "".join(
        character if character.isalnum() or character in "-_ " else "_"
        for character in record["content"]["job_title"]
    ).strip()
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_title or "job-description"}.pdf"',
        },
    )


@app.get("/")
def home():
    return {
        "message": "Welcome to AI-Powered Job Description Writer",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Job Description Writer"
    }
