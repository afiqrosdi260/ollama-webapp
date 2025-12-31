import os
import shutil
import uuid
from typing import List, Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel

from backend.config import settings
from backend.memory.redis_client import redis_client
from backend.extraction.service import process_file
from backend.llm.client import llm_client

router = APIRouter()

class ChatRequest(BaseModel):
    session_id: str
    message: str
    model: Optional[str] = None

class UploadResponse(BaseModel):
    session_id: str
    filename: str
    message: str

@router.post("/chat")
async def chat_endpoint(request: ChatRequest):
    """
    Chat endpoint with context injection.
    """
    session_id = request.session_id
    user_message = request.message

    # 1. Retrieve History
    history = redis_client.get_chat_history(session_id)
    
    # 2. Retrieve Context
    context = redis_client.get_document_context(session_id)

    # 3. Construct Prompt
    messages = []
    
    # System Prompt
    messages.append({
        "role": "system", 
        "content": "You are an AI assistant answering questions based on the provided document."
    })

    # Inject Context if exists
    if context:
        # We inject the context as a user message just before the actual question, 
        # or as part of the system prompt. The requirement says:
        # USER: "DOCUMENT CONTENT: ... "
        # USER: "<user question>"
        # So we append it to history/messages logic.
        
        # Check if we already injected context in history? 
        # Redis stores raw messages. We reconstruct the *prompt* here.
        # Simple strategy: Always put context before the latest question in the prompt sent to LLM.
        messages.append({
            "role": "user",
            "content": f"DOCUMENT CONTENT:\n\n{context}"
        })

    # Append History
    # We might need to be careful not to double-inject context if it was saved in history.
    # The requirement says Redis stores chat messages. 
    # Usually we don't store the massive context in the chat history list itself, 
    # but inject it dynamically.
    messages.extend(history)
    
    # Append Current Message
    messages.append({"role": "user", "content": user_message})

    # 4. Save User Message to History (Background)
    redis_client.add_message(session_id, "user", user_message)

    # 5. Stream Response
    async def response_generator():
        full_response = ""
        async for chunk in llm_client.chat_stream(messages):
            full_response += chunk
            yield chunk
        
        # Save Assistant Message to History
        redis_client.add_message(session_id, "assistant", full_response)

    return StreamingResponse(response_generator(), media_type="text/event-stream")

@router.post("/upload", response_model=UploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    session_id: str = Form(...)
):
    """
    Handles file upload and extraction.
    """
    # Validate file size
    file.file.seek(0, 2)
    size = file.file.tell()
    await file.seek(0)
    
    if size > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large")

    # Save to temp
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["pdf", "png", "jpg", "jpeg"]:
        raise HTTPException(status_code=400, detail="Unsupported file type")

    temp_filename = f"{uuid.uuid4()}.{ext}"
    temp_path = os.path.join(settings.TEMP_DIR, temp_filename)
    
    try:
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Perform Extraction
        text = await process_file(temp_path, file.content_type)
        
        # Save to Redis
        redis_client.save_document_context(session_id, text)
        
        # Cleanup
        os.remove(temp_path)
        
        return UploadResponse(
            session_id=session_id,
            filename=file.filename,
            message="File processed and context updated."
        )

    except Exception as e:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

@router.get("/models")
async def list_models():
    """
    Returns available models.
    """
    return {
        "models": [
            {"id": settings.LLM_MODEL_NAME, "name": settings.LLM_MODEL_NAME},
            # Placeholder for others
        ]
    }

