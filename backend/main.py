import os
from dotenv import load_dotenv
from fastapi import FastAPI,HTTPException #Imports the FastAPI class so we can create an application.
from pydantic import BaseModel, Field
import httpx
import uuid

load_dotenv()
OLLAMA_URL=os.getenv("OLLAMA_URL")
OLLAMA_MODEL=os.getenv("OLLAMA_MODEL")

if not OLLAMA_URL or not OLLAMA_MODEL:
    raise RuntimeError("OLLAMA_URL and OLLAMA_MODEL must be configured in .env")

conversations={}


app=FastAPI()#Creates our FastAPI application instance

@app.get("/") #Registers a handler for HTTP GET requests sent to the root path /.
def home():#Defines the Python function that handles those requests.
    return {"message":"AI Knowledge Platform is running"} #Defines the Python function that handles those requests.

@app.get("/api/v1/status")
def get_status():
    return {
        "project":"AI Knowledge Platform",
        "status":"in development",
        "features":{
            "chat":"planned",
            "document_qa":"planned",
            "image_generation":"planned"
        }
    }

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    conversation_id: str | None = None

@app.post("/api/v1/chat")
async def chat(request: ChatRequest):

    if request.conversation_id is None:
        conversation_id = str(uuid.uuid4())
        conversations[conversation_id] = []
    else:
        conversation_id = request.conversation_id
        if conversation_id not in conversations:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found."
            )
    conversations[conversation_id].append({
        "role": "user",
        "content": request.message
    })
    prompt = "\n".join(
        f"{message['role']}: {message['content']}"
        for message in conversations[conversation_id]
    )
    print("DEBUG conversation history:", conversations[conversation_id])
    print("DEBUG prompt:", prompt)

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{OLLAMA_URL}/api/generate",
                json={
                    "model":OLLAMA_MODEL,
                    "prompt":prompt,
                    "stream":False,
                }
            )
        response.raise_for_status()
        result = response.json()

        reply=result["response"]
        conversations[conversation_id].append({
            "role":"assistant",
            "content":reply
        })

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="The AI model took too long to respond."
        )

    except httpx.ConnectError:
        raise HTTPException(
            status_code=503,
            detail="The AI service is unavailable. Please try again later."
        )

    except httpx.HTTPStatusError:
        raise HTTPException(
            status_code=502,
            detail="The AI service returned an error."
        )

    else:
        return {
            "conversation_id": conversation_id,
            "message": request.message,
            "reply": reply,
            "model": OLLAMA_MODEL,
        }
