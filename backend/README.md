# QUILL AI — Backend Service (FastAPI)

> **Core API services for QUILL AI: The Enchanted Desk.**

This service provides the foundational backend architecture for QUILL AI, built using **FastAPI**, **Uvicorn**, **Pydantic Settings**, and **HTTPX**.

---

## Architecture Overview

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # Application factory, middleware & root endpoints
│   ├── core/
│   │   ├── __init__.py
│   │   └── config.py           # Pydantic Settings configuration & CORS setup
│   ├── schemas/                # Pydantic request/response schemas
│   │   ├── __init__.py
│   │   └── transcriptions.py   # TranscriptionRequest & TranscriptionResponse
│   ├── services/               # Business & external integration services
│   │   ├── __init__.py
│   │   └── whisper.py          # Whisper speech-to-text service (HTTPX client)
│   └── api/
│       ├── __init__.py
│       └── routes/
│           ├── __init__.py     # API router aggregation
│           ├── health.py       # Health-check endpoints
│           ├── recordings.py   # Audio recording upload & container validation
│           └── transcriptions.py # Speech-to-text transcription endpoint
├── tests/
│   ├── __init__.py
│   ├── test_health.py          # Automated endpoint & CORS tests (5 tests)
│   ├── test_recordings.py      # Audio upload & security tests (25 tests)
│   └── test_transcriptions.py  # Whisper STT & retry policy tests (20 tests)
├── storage/                    # Local audio storage (gitignored)
│   └── recordings/
├── .env.example                # Environment variable template
├── .gitignore
├── requirements.txt            # Minimal production & testing dependencies
└── README.md
```

---

## Prerequisites

- **Python**: Version `3.11.x` or higher
- **Operating System**: Windows / macOS / Linux

---

## Windows Setup & Installation

### 1. Create a Virtual Environment

Open PowerShell or Command Prompt in the `backend/` directory:

```powershell
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment (Windows PowerShell)
.\.venv\Scripts\Activate.ps1

# (Alternative: Windows Command Prompt)
# .\.venv\Scripts\activate.bat
```

> **Note on PowerShell Execution Policy**: If script activation is restricted, run:
> `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`

### 2. Install Dependencies

```powershell
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Key environment configuration variables:
- `PROJECT_NAME`: Application name (default: `"QUILL AI"`).
- `ALLOWED_ORIGINS`: Allowed CORS origins as JSON array (default: `["http://localhost:3000"]`).
- `RECORDINGS_DIR`: Storage path for uploaded audio (default: `"storage/recordings"`).
- `MAX_UPLOAD_SIZE_BYTES`: Max recording size (default: `26214400` = 25 MB).
- `OPENAI_API_KEY`: Secret API key for OpenAI Whisper speech-to-text.
- `WHISPER_MODEL`: Model identifier (default: `"whisper-1"`).
- `WHISPER_TIMEOUT`: Request timeout in seconds (default: `60.0`).

---

## Running the Application

Start the development server with live reload:

```powershell
# From the backend/ directory:
uvicorn app.main:app --reload --port 8000

# Or run via Python module:
python -m uvicorn app.main:app --reload --port 8000
```

The server will be available at:
- **Base URL**: `http://localhost:8000`
- **Interactive Swagger Docs**: `http://localhost:8000/docs`
- **ReDoc Documentation**: `http://localhost:8000/redoc`

---

## Available Endpoints

| Method | Endpoint | Description |
| :---: | :--- | :--- |
| `GET` | `/` | API Root Welcome metadata & documentation links |
| `GET` | `/api/v1/health` | Service health status, app name, and API version |
| `POST` | `/api/v1/recordings/upload` | Secure audio recording upload with container verification |
| `POST` | `/api/v1/transcriptions/` | Speech-to-text transcription via OpenAI Whisper |
| `GET` | `/docs` | Interactive Swagger OpenAPI specification |
| `GET` | `/redoc` | Interactive ReDoc API documentation |

---

### 1. Audio Upload Specification (`POST /api/v1/recordings/upload`)

**Multipart/Form-Data Parameters:**
- `file` (*required*): Binary audio file. Supported formats: `.webm`, `.wav`, `.ogg`, `.mp4`, `.m4a`, `.mp3`, `.aac`.
- `mode_id` (*optional*): Canonical intelligence mode (`rita`, `hermione`, `lockhart`, `arthur`, `mcgonagall`, `dumbledore`).
- `duration_seconds` (*optional*): Real recorded time in seconds (`0.0` to `7200.0`).

**Security & Limits:**
- Maximum upload size: `25 MB` (strictly enforced during chunked streaming).
- Signature validation: Binary magic bytes must match the declared file extension.
- Filename sanitization: Client filenames are discarded; private UUID-based storage filenames (`rec_{uuid4}.webm`) prevent path traversal.
- Resource cleanup: UploadFile handles and partial files on disk are always closed and cleaned up on errors.
- Private storage: Uploaded audio is stored outside any public static routes in `storage/recordings/`.

#### Sample Response (`201 Created`)
```json
{
  "recording_id": "rec_e8b91986427d42858da372fb3676cf74",
  "original_filename": "voice_note.webm",
  "stored_filename": "rec_e8b91986427d42858da372fb3676cf74.webm",
  "mime_type": "audio/webm",
  "file_size_bytes": 1048576,
  "duration_seconds": 18.5,
  "mode_id": "hermione",
  "created_at": "2026-11-23T19:45:00.000000+00:00"
}
```

#### Example cURL Upload Command
```bash
curl -X POST "http://localhost:8000/api/v1/recordings/upload" \
  -H "accept: application/json" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@thought.webm;type=audio/webm" \
  -F "mode_id=hermione" \
  -F "duration_seconds=18.5"
```

---

### 2. Speech-to-Text Transcription (`POST /api/v1/transcriptions/`)

Synchronously transcribes an existing uploaded recording using OpenAI's Whisper model (`whisper-1`).

**JSON Request Body:**
- `recording_id` (*required*, string): Exact ID format `^rec_[0-9a-f]{32}$`. Must reference an existing recording file.
- `language` (*optional*, string, default `"auto"`): Target language code (`"auto"`, `"en"`, `"hi"`). When `"auto"`, the language field is omitted in the Whisper payload to trigger provider auto-detection.
- `prompt` (*optional*, string, max 200 characters): Optional context hint or spelling guide passed to Whisper.
- `mode_id` (*optional*, string): Canonical intelligence mode (`rita`, `hermione`, `lockhart`, `arthur`, `mcgonagall`, `dumbledore`). Preserved in the response for downstream pipeline routing.

#### Sample Response (`200 OK`)
```json
{
  "transcription_id": "trn_a1b2c3d4e5f60718293a4b5c6d7e8f90",
  "recording_id": "rec_e8b91986427d42858da372fb3676cf74",
  "status": "completed",
  "text": "The quill danced across the parchment with extraordinary haste.",
  "language": "en",
  "duration_seconds": 18.5,
  "words_count": 9,
  "mode_id": "hermione",
  "created_at": "2026-11-24T00:30:00.000000+00:00"
}
```

#### Error Status Codes
- `400 Bad Request`: Empty transcript generated, invalid/unsupported audio format (e.g. standalone raw `.aac` without container), prompt exceeding 200 characters, or ambiguous recording files on disk.
- `404 Not Found`: Recording file for `recording_id` does not exist in storage.
- `422 Unprocessable Entity`: Invalid `recording_id` regex pattern, unsupported language code, or invalid `mode_id`.
- `502 Bad Gateway`: Upstream Whisper failure:
  - `401 Unauthorized` (invalid API key; no retry attempted).
  - `429 Rate Limit Exceeded` (persisting after 2 retries with exponential backoff).
  - `5xx Upstream Server Error` (persisting after 2 retries with exponential backoff and jitter).
- `503 Service Unavailable`: Backend `OPENAI_API_KEY` is not configured or is empty.
- `504 Gateway Timeout`: Whisper API request timed out (connect timeout retried once; read timeouts not retried to prevent duplicate transcription execution).

#### Example cURL Transcription Command
```bash
curl -X POST "http://localhost:8000/api/v1/transcriptions/" \
  -H "Content-Type: application/json" \
  -d '{
    "recording_id": "rec_e8b91986427d42858da372fb3676cf74",
    "language": "auto",
    "mode_id": "hermione"
  }'
```

#### Security, Resiliency & Privacy
- **Zero-Leak Logging**: To strictly protect user privacy, raw audio bytes, transcripts, and API keys are NEVER logged. Only safe processing metrics (`words_count`, `duration_seconds`, `language`) are recorded.
- **Granular Retries**:
  - `401`: Never retried (fail immediately).
  - `429`: Up to 2 retries (total 3 attempts) with backoff respecting `Retry-After` (capped at 10s).
  - `5xx`: Up to 2 retries with backoff and jitter.
  - `ConnectTimeout`: 1 retry (1s delay).
  - `ReadTimeout`: Never retried (prevents duplicate processing).
- **Format Handling**: Browser MediaRecorder recordings (`.webm` with Opus audio, `.mp4`, `.ogg`, `.wav`) are natively supported by Whisper. Raw ADTS `.aac` audio is safely rejected upfront with HTTP 400.
- **Path Resolution**: Strict verification ensures resolved files reside strictly inside the configured `storage/recordings/` directory with exact single-file matching.

---

## Running Automated Tests

Run the complete test suite using `pytest` from the `backend/` directory:

```powershell
python -m pytest tests/ -vv -s -p no:asyncio
```

The test suite contains **50 automated tests** covering:
- **`test_health.py` (5 tests)**: Root endpoint metadata, health check schema, CORS preflight handling, and settings defaults.
- **`test_recordings.py` (25 tests)**: Chunked size limit enforcement, container magic byte validation (WebM, WAV, OGG, MP4, MP3, AAC), path traversal resistance, safe UUID storage, and UploadFile handle cleanup.
- **`test_transcriptions.py` (20 tests)**: Whisper integration with mocked HTTPX transport, language parameter passing & omission for `"auto"`, Hindi Devanagari text preservation, retry policies (401, 429, 5xx, timeouts), missing API key 503 handling, invalid ID pattern 422, zero leakage in application logs, and word counting.

---

## Prototype Scope & Boundaries

In accordance with Phase 8.3A specifications:
- **Speech-to-Text Backend Complete**: Synchronous Whisper transcription endpoint (`POST /api/v1/transcriptions/`) with full error translation and retry handling.
- **Next Phase (8.3B & 8.3C)**: Frontend transcription trigger button, audio review transcription badge/editor, and mode transformation pipeline (Gemini).
- **Secrets Management**: Secrets loaded exclusively through environment variables via Pydantic Settings; zero credentials or API keys in repository files or log outputs.
