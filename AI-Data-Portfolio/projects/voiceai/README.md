# VoiceAI — Local Text-to-Speech & Speech-to-Text

A small full-stack speech application with a browser frontend and FastAPI backend.

## Features

- Text-to-speech using Kokoro (`af_heart` voice).
- Audio transcription using Faster-Whisper (`base` model).
- WAV playback and download.
- Upload size cap and basic audio-extension validation.

## Stack

Python, FastAPI, Kokoro, Faster-Whisper, NumPy, SoundFile, HTML, CSS and JavaScript.

## Run locally (Windows PowerShell)

Use Python 3.12 in a virtual environment. Install eSpeak NG if Kokoro's phonemizer setup requires it.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

Open `http://127.0.0.1:8000/docs` to inspect the API. In a second terminal, serve the frontend folder with VS Code Live Server or another static file server, then open `frontend/index.html` through that server. The frontend expects the API at `http://127.0.0.1:8000`.

## First-run notes

- Model weights are downloaded on first inference; allow extra time and disk space.
- CPU inference can be slow. This project is intended as a local prototype.
- If Faster-Whisper reports a PyAV `metadata_errors` argument error, ensure the installed PyAV version matches the pinned `av<19` constraint: `python -m pip install --force-reinstall "av>=12,<19"`.
- Kokoro's language/voice support and system requirements may change; consult the upstream model documentation if setup differs.

## Current limitations

- No authentication, persistence, job queue, streaming progress or deployment configuration.
- CORS is permissive for local development and must be restricted before deployment.
- Audio upload validation is basic; production deployment needs stronger content validation, resource limits and abuse protection.
- The code has not been verified on every Windows/Python combination. Test both endpoints locally before describing it as fully working.
