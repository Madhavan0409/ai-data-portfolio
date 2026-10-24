# AI Knowledge Platform — API Prototype

A small FastAPI service that sends a prompt to a locally running Ollama model. Document question-answering and image generation are future features, not implemented in this snapshot.

## Stack

Python, FastAPI, HTTPX async client, Pydantic and Ollama.

## Run

1. Install Ollama and pull a model, for example `ollama pull qwen2.5:3b`.
2. Copy `.env.example` to `.env` and adjust the values if needed.
3. Create a virtual environment and install dependencies:

   ```powershell
   py -3.12 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn backend.main:app --reload
   ```

4. Test the API at `http://127.0.0.1:8000/docs`.

## API

- `GET /` — health-style welcome message
- `GET /api/v1/status` — current feature status
- `POST /api/v1/chat` — JSON body: `{"message": "Explain embeddings simply"}`

## Status and limitations

This is an in-development prototype. It does not yet implement RAG, document ingestion, conversation persistence, authentication or a frontend. Keep `.env` local; never commit secrets or private configuration.
