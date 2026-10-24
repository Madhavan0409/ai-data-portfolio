import os

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

load_dotenv()
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")

app = FastAPI(title="AI Knowledge Platform", version="0.1.0")


@app.get("/")
def home():
    return {"message": "AI Knowledge Platform API is running"}


@app.get("/api/v1/status")
def get_status():
    return {
        "project": "AI Knowledge Platform",
        "status": "in development",
        "features": {
            "chat": "prototype",
            "document_qa": "planned",
            "image_generation": "planned",
        },
    }


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


@app.post("/api/v1/chat")
async def chat(request: ChatRequest):
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{OLLAMA_URL}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": request.message,
                    "stream": False,
                },
            )
            response.raise_for_status()
            result = response.json()
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=504, detail="The AI model took too long to respond."
        ) from exc
    except httpx.ConnectError as exc:
        raise HTTPException(
            status_code=503,
            detail="The AI service is unavailable. Check that Ollama is running.",
        ) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502, detail="The AI service returned an error."
        ) from exc
    except (KeyError, ValueError) as exc:
        raise HTTPException(
            status_code=502, detail="The AI service returned an unexpected response."
        ) from exc

    return {
        "message": request.message,
        "reply": result["response"],
        "model": OLLAMA_MODEL,
    }
