import io
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from kokoro import KPipeline
from faster_whisper import WhisperModel

app = FastAPI(title="VoiceAI", version="0.1.0")

# Permissive CORS is for local development only. Restrict origins before deployment.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

tts_pipeline = None
stt_model = None


def get_tts():
    global tts_pipeline
    if tts_pipeline is None:
        tts_pipeline = KPipeline(lang_code="a")
    return tts_pipeline


def get_stt():
    global stt_model
    if stt_model is None:
        stt_model = WhisperModel("base", device="cpu", compute_type="int8")
    return stt_model


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


@app.get("/")
def home():
    return {"message": "VoiceAI API is running", "docs": "/docs"}


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/tts")
def text_to_speech(request: SpeechRequest):
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Please enter some text.")

    try:
        chunks = [
            audio for _, _, audio in get_tts()(text, voice="af_heart")
        ]
        if not chunks:
            raise HTTPException(status_code=500, detail="No audio was generated.")

        audio = np.concatenate(chunks)
        buffer = io.BytesIO()
        sf.write(buffer, audio, 24000, format="WAV")
        buffer.seek(0)
        return StreamingResponse(
            buffer,
            media_type="audio/wav",
            headers={"Content-Disposition": 'attachment; filename="speech.wav"'},
        )
    except HTTPException:
        raise
    except Exception as exc:
        # Keep detailed diagnostics in the server log, not in the public response.
        print(f"TTS error: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=500,
            detail="Speech generation failed. Check the backend terminal for details.",
        ) from exc


@app.post("/api/stt")
def speech_to_text(audio: UploadFile = File(...)):
    allowed_extensions = {".wav", ".mp3", ".m4a", ".ogg", ".flac", ".webm"}
    suffix = Path(audio.filename or "").suffix.lower()

    if suffix not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio format. Try WAV, MP3, M4A, OGG, FLAC, or WEBM.",
        )

    temp_path = None
    try:
        content = audio.file.read()
        if not content:
            raise HTTPException(status_code=400, detail="The uploaded file is empty.")
        if len(content) > 25 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="Maximum upload size is 25 MB.")

        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as temp:
            temp.write(content)
            temp_path = temp.name

        segments, info = get_stt().transcribe(temp_path, beam_size=1)
        transcript = " ".join(segment.text.strip() for segment in segments)

        return {"text": transcript, "language": info.language}
    except HTTPException:
        raise
    except Exception as exc:
        print(f"STT error: {type(exc).__name__}: {exc}")
        raise HTTPException(
            status_code=500,
            detail="Transcription failed. Check the backend terminal for details.",
        ) from exc
    finally:
        if temp_path:
            Path(temp_path).unlink(missing_ok=True)
        audio.file.close()
