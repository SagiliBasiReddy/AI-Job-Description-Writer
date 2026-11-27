# AI Job Description Writer

AI Job Description Writer is a full-stack web application for creating, reviewing, approving, and exporting job descriptions. It combines an AI-generated draft workflow with a hybrid bias-review system and role-based Manager/HR dashboards.

## Features

### Manager features

- Sign in with the demo Manager account
- Create a structured job-description draft
- Generate a description with an LLM
- Edit and save the generated description
- Check text for potentially biased language
- Apply rule-based or LLM-informed alternative wording
- Recheck the description after editing
- Submit a draft to HR
- Review draft history and statuses
- Correct and resubmit rejected descriptions
- Delete eligible draft or rejected records
- Download PDFs for approved descriptions

### HR features

- Sign in with the demo HR account
- Review submitted, approved, and rejected records
- Edit submitted descriptions
- Save corrections
- Approve or reject descriptions
- Delete approved or rejected records
- Download approved descriptions as PDF files

### Bias review features

- Local JSON-rule matching
- Case-insensitive phrase detection
- Overlapping-match suppression
- Sentence and full-description context extraction
- Contextual LLM validation
- Potential-bias confidence scores
- Suggested inclusive alternatives
- Rule-based fallback when the LLM is unavailable

## Application Workflow

```text
Manager enters requirements
        |
        v
Draft is saved
        |
        v
LLM generates job description
        |
        v
Manager edits and saves text
        |
        v
Hybrid bias check is performed
        |
        v
Manager submits description to HR
        |
        v
HR reviews, edits, and approves/rejects
        |
        +--> Approved --> PDF download
        |
        +--> Rejected --> Manager correction and resubmission
```

## Technology Stack

### Frontend

- React 18
- Vite 6
- JavaScript/JSX
- CSS
- Browser `fetch` API
- Browser `localStorage`
- ReportLab PDF download through the backend API

### Backend

- Python 3
- FastAPI
- Uvicorn
- Pydantic
- HTTPX
- python-dotenv
- ReportLab
- OpenRouter OpenAI-compatible API

### Current Storage

The application currently uses an in-memory Python dictionary.

Important consequences:

- Records are deleted when the backend restarts
- Sessions are deleted when the backend restarts
- Login tokens are temporary
- There is no database-backed audit history
- This setup is intended for local demonstration and development

## Project Structure

```text
AI-powered Job Description creation/
|-- backend/
|   |-- app/
|   |   |-- data/
|   |   |   `-- biased_phrases.json
|   |   |-- prompts/
|   |   |   `-- prompts.py
|   |   |-- services/
|   |   |   |-- bias_generator.py
|   |   |   |-- jd_generator.py
|   |   |   |-- llm_validator.py
|   |   |   `-- pdf_generator.py
|   |   |-- auth.py
|   |   |-- main.py
|   |   `-- storage.py
|   |-- .env
|   |-- requirements.txt
|   `-- venv/
|-- frontend/
|   |-- src/
|   |   |-- pages/
|   |   |   |-- Hiringdashboard.jsx
|   |   |   |-- hrdashboard.jsx
|   |   |   `-- login.jsx
|   |   |-- app.jsx
|   |   |-- main.jsx
|   |   `-- style.css
|   |-- dist/
|   |-- index.html
|   `-- package.json
`-- README.md
```

## Demo Accounts

| Role | Username | Password |
|---|---|---|
| Manager | `manager` | `manager123` |
| HR | `hr` | `hr123` |

## Prerequisites

Install the following:

- Python 3.11 or newer
- Node.js and npm
- An active OpenRouter API key for live AI generation and bias validation
- Windows PowerShell

## Installation

Run these commands from the project root:

```powershell
cd "C:\Users\sagil\AI-powered Job Description creation"
```

### Backend setup

```powershell
cd backend
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

The backend dependencies are:

```text
fastapi
uvicorn
httpx
python-dotenv
reportlab
```

### Frontend setup

```powershell
cd "..\frontend"
npm install
```

## Environment Configuration

Create or update:

```text
backend/.env
```

Use this format:

```dotenv
OPENROUTER_API_KEY=your-openrouter-api-key
OPENROUTER_MODEL=openai/gpt-4o-mini
OPENROUTER_HTTP_REFERER=http://127.0.0.1:5173
```

Do not commit real API keys. Keep `.env` private and rotate any key that may have been exposed.

`OPENROUTER_MODEL` is optional. If it is omitted, the application uses:

```text
openai/gpt-4o-mini
```

## Running the Application

Start both servers in separate terminals.

### Terminal 1: Backend

```powershell
cd "C:\Users\sagil\AI-powered Job Description creation\backend"
.\venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Backend URLs:

```text
Application: http://127.0.0.1:8001
Swagger UI:  http://127.0.0.1:8001/docs
Health:      http://127.0.0.1:8001/health
```

### Terminal 2: Frontend

```powershell
cd "C:\Users\sagil\AI-powered Job Description creation\frontend"
npm run dev
```

Frontend URL:

```text
http://127.0.0.1:5173
```

Keep both servers running while using the application.

## Using the Application

1. Open `http://127.0.0.1:5173`.
2. Confirm that the login page reports `Backend: Connected`.
3. Sign in as the Manager.
4. Enter all required job requirements.
5. Save the draft.
6. Select **Generate with AI**.
7. Review and edit the generated description.
8. Select **Check Potential Bias**.
9. Apply alternatives where appropriate.
10. Submit the description to HR.
11. Sign out and sign in as HR.
12. Review the submitted record.
13. Approve or reject it.
14. Open an approved record and select **Download PDF**.

## AI Model Configuration

### Provider

The project uses OpenRouter as the model gateway.

```text
Endpoint: https://openrouter.ai/api/v1/chat/completions
Protocol: OpenAI-compatible Chat Completions
Provider: OpenRouter
Default model: openai/gpt-4o-mini
```

OpenRouter delivers requests to the selected model while keeping the application's HTTP integration consistent.

### Job-description generation model

Model implementation:

- [backend/app/services/jd_generator.py](backend/app/services/jd_generator.py)
- [backend/app/prompts/prompts.py](backend/app/prompts/prompts.py)

Current settings:

| Setting | Value |
|---|---:|
| Model | `openai/gpt-4o-mini` |
| Temperature | `0.3` |
| Maximum output tokens | `1400` |
| Request timeout | `60 seconds` |

The generation prompt instructs the model to:

- Use only the supplied hiring requirements
- Produce a professional, structured description
- Not invent policies
- Not invent salary amounts
- Not invent qualifications
- Not invent benefits
- Omit absent details rather than guess

### Contextual bias-validation model

Model implementation:

- [backend/app/services/llm_validator.py](backend/app/services/llm_validator.py)
- [backend/app/services/bias_generator.py](backend/app/services/bias_generator.py)

Current settings:

| Setting | Value |
|---|---:|
| Model | `openai/gpt-4o-mini` |
| Temperature | `0.2` |
| Maximum output tokens | `500` |
| Request timeout | `60 seconds` |
| Expected response | JSON object |

The bias validator returns:

```json
{
  "phrase": "detected phrase",
  "is_potentially_biased": true,
  "explanation": "Contextual explanation",
  "suggested_alternative": "Inclusive alternative",
  "confidence": 0.85
}
```

Confidence is returned on a scale from `0` to `1`.

## How Bias Detection Works

The bias system is hybrid and operates in two stages.

### Stage 1: Local rule-based detection

[backend/app/data/biased_phrases.json](backend/app/data/biased_phrases.json) contains JSON rules with:

- `phrase`
- `category`
- `alternative`
- `reason`
- `severity`

The detector:

1. Loads the phrase rules.
2. Performs case-insensitive matching.
3. Extracts the containing sentence.
4. Suppresses overlapping matches.
5. Returns structured initial flags.

Example matches:

| Detected text | Category | Suggested alternative |
|---|---|---|
| `young and energetic` | Age-related language | `motivated and proactive` |
| `young` | Age-related language | `motivated` |
| `energetic` | Context-dependent language | `proactive and enthusiastic` |
| `native English speaker` | Language-related exclusion | `English proficiency appropriate for the role` |
| `digital native` | Age-related implication | `comfortable using digital technologies` |
| `salesman` | Gendered language | `sales representative` |
| `he will` | Gendered language | `the selected candidate will` |
| `culture fit` | Subjective screening | `alignment with demonstrated team values` |

### Overlap handling

Overlapping matches are suppressed. For example:

```text
"young and energetic"
```

The combined phrase is matched as one high-level age-related flag instead of duplicate standalone results for the entire overlapping phrase.

### Stage 2: LLM contextual validation

If a rule produces a match and an OpenRouter key is configured, the application sends:

- The detected phrase
- Its category
- Its containing sentence
- Its initial alternative
- The complete job description

The LLM returns whether the phrase appears problematic in context, an explanation, an alternative, and a confidence score.

These contextual fields are merged with the rule-based result.

### LLM failure behavior

If generation or contextual validation fails, rule-based detection remains available for bias checks when possible.

LLM failures can include:

- Missing API key
- Invalid key
- OpenRouter credit exhaustion
- Rate limiting
- Model/provider unavailability
- Invalid model response
- Network timeout

A validation error is attached to the result rather than silently removing all findings.

The output is an assistive HR review signal, not a legal determination or a guarantee that discrimination is present or absent.

## PDF Generation

Approved-only PDFs are generated by:

- [backend/app/services/pdf_generator.py](backend/app/services/pdf_generator.py)

The PDF route is:

```text
GET /job-descriptions/{record_id}/pdf
```

The backend:

1. Verifies the bearer session
2. Verifies that the record exists
3. Verifies that it is approved
4. Applies the Manager ownership restriction where applicable
5. Generates PDF bytes with ReportLab
6. Returns an attachment response

## Authentication and Authorization

The application uses demo bearer-token sessions:

- Login returns an `access_token`
- The frontend stores session information in `localStorage`
- Requests send:

```text
Authorization: Bearer <access_token>
```

- Manager routes require the `manager` role
- HR routes require the `hr` role
- PDF access requires authentication
- Managers can only access and modify their own records
- HR can access submitted/approved/rejected records and download approved PDFs

The demo passwords are stored using PBKDF2-derived hashes generated by a fixed application salt. This is not production-grade user management and should be replaced before deployment.

## API Overview

| Method | Route | Role | Purpose |
|---|---|---|---|
| `POST` | `/auth/login` | Public | Login |
| `POST` | `/auth/logout` | Authenticated | Logout |
| `GET` | `/auth/me` | Authenticated | Validate current session |
| `POST` | `/job-descriptions` | Manager | Create draft |
| `GET` | `/job-descriptions/mine` | Manager | List owned records |
| `POST` | `/job-descriptions/{id}/generate` | Manager | Generate text |
| `POST` | `/job-descriptions/{id}/bias-check` | Manager | Check bias |
| `PUT` | `/job-descriptions/{id}/description` | Manager | Save generated text |
| `POST` | `/job-descriptions/{id}/submit` | Manager | Submit to HR |
| `GET` | `/job-descriptions/{id}/pdf` | Manager/HR | Download approved PDF |
| `GET` | `/hr/job-descriptions` | HR | List HR review records |
| `PUT` | `/hr/job-descriptions/{id}` | HR | Save HR corrections |
| `POST` | `/hr/job-descriptions/{id}/decision` | HR | Approve/reject |
| `DELETE` | `/hr/job-descriptions/{id}` | HR | Delete eligible record |
| `GET` | `/health` | Public | Backend health |

## Status Values

Job descriptions use one of these states:

| Status | Meaning |
|---|---|
| `draft` | Saved by Manager, not submitted |
| `submitted` | Awaiting HR review |
| `approved` | Approved by HR; PDF available |
| `rejected` | Rejected by HR; eligible for correction/resubmission |

Deletion restrictions:

- Submitted records cannot be deleted
- Manager drafts can be deleted
- Rejected and approved records can be deleted by the applicable role
- A Manager cannot delete another Manager's record

## Building the Frontend

Create an optimized Vite build:

```powershell
cd frontend
npx vite build
```

Output is generated in:

```text
frontend/dist/
```

## Troubleshooting

### Backend unavailable

Check:

- The backend terminal is running
- Port `8001` is available
- The health URL responds

```powershell
Invoke-RestMethod http://127.0.0.1:8001/health
```

### Frontend cannot call backend

Check the backend CORS origins and frontend URLs:

- Backend: `http://127.0.0.1:8001`
- Frontend: `http://127.0.0.1:5173`

Do not open the frontend through an origin not included in the backend's CORS configuration.

### AI generation or validation fails

Check:

- `backend/.env` exists
- `OPENROUTER_API_KEY` is valid
- `OPENROUTER_MODEL` is valid
- The OpenRouter account has credits
- The backend was restarted after changing `.env`

Restart the backend after environment changes:

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

### Session appears expired

Restarting the backend resets in-memory sessions. Log in again.

### PDF does not appear

Verify that:

- The record is approved
- HR or the owning Manager downloaded it
- The PDF route is present in Swagger
- The backend has been restarted after PDF changes
- ReportLab is installed

### Records disappear

This is expected because storage is currently in memory. Restarting the backend clears records.

## Security and Production Recommendations

Before production deployment:

- Replace demo authentication
- Use database-backed users and sessions
- Hash passwords with Argon2 or bcrypt
- Use secure HTTP-only cookies or a production token strategy
- Rotate and protect OpenRouter API keys
- Remove committed or exposed secrets
- Replace in-memory storage with PostgreSQL, MySQL, or SQLite
- Add rate limiting
- Add audit logging
- Add automated backend and frontend tests
- Configure environment-specific API URLs
- Add HTTPS and production CORS settings
- Add PDF preview and filename sanitization review
- Add role-specific activity and decision history
- Add model timeout, retry, and provider fallback handling

## Limitations

- Storage is not persistent
- Authentication is demo-only
- No database migrations are present
- No deployed production hosting configuration is included
- PDF output is text-based and does not include a custom logo or template styling
- Bias findings are assistive recommendations, not legal conclusions
- LLM output may vary between requests
- Rule matching is text-based and can miss indirect or paraphrased bias
