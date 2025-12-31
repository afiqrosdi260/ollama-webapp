# Ollama Web App MVP

A modular, production-ready Chatbot application with document support (PDF/Image) using Qwen-VL for extraction and a text-only LLM for chat.

## Architecture

1.  **Frontend (Vue 3 + Vite):** Clean chat interface, file upload, session management.
2.  **Backend (FastAPI):** API Gateway, session handling, orchestration.
3.  **Memory (Redis):** Stores chat history and extracted document context.
4.  **Extraction Service:** Decoupled service that converts PDFs to images and uses Qwen-VL (via API) to extract text/layout.
5.  **LLM Service:** Abstracted interface to communicate with text-only LLMs (e.g., Ollama, vLLM).

## Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- **Redis** (running locally or in Docker)
- **Poppler** (for PDF conversion)
- **Ollama** (running locally) or access to an OpenAI-compatible LLM API.
- **Qwen-VL API access** (or local Qwen-VL instance compatible with OpenAI Vision API).

### Installing Poppler
- macOS: `brew install poppler`
- Ubuntu: `sudo apt-get install poppler-utils`
- Windows: Download binary and add to PATH.

## Setup & Run

### 1. Database (Redis)
Run Redis using Docker:
```bash
docker run -d -p 6379:6379 redis
```

### 2. Backend

1.  Navigate to `backend`:
    ```bash
    # From the project root (ollama_webapp/)
    # Create virtual environment
    python3 -m venv venv
    source venv/bin/activate
    pip install -r backend/requirements.txt
    ```
3.  Configure Environment:
    ```bash
    cp backend/.env.example backend/.env
    ```
    **Critical:** Edit `backend/.env`.
    - Set `QWEN_API_URL` to your Qwen-VL endpoint.
    - Set `LLM_API_URL` to your Ollama endpoint.

4.  Run the Server:
    ```bash
    # Run from the project root
    python -m backend.main
    ```
    Server will start at `http://0.0.0.0:8000`.

### 3. Frontend

1.  Navigate to `frontend`:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Configure Environment:
    ```bash
    cp .env.example .env
    ```
    (Ensure `VITE_API_BASE_URL` points to your backend).

4.  Run the Development Server:
    ```bash
    npm run dev
    ```
    Access at `http://localhost:5173`.

## Usage

1.  Open the web app.
2.  (Optional) Click "Upload Docs" to upload a PDF or Image.
    - The backend converts PDF -> Images.
    - Sends Images -> Qwen-VL.
    - Text is extracted and stored in Redis `doc:{session_id}`.
3.  Type a message in the chat.
    - The backend retrieves context from Redis.
    - Injects it into the System Prompt.
    - Streams the answer from the LLM.

## Future Improvements

- **WebSocket/SSE**: Refine streaming for better bi-directional communication.
- **Vector Database**: Replace Redis `doc:{session_id}` with a Vector DB (Chroma/pgvector) for RAG over large documents (chunking + embedding).
- **Authentication**: Add user login.
- **Model Selection**: Dynamic dropdown fetching models from Ollama/Provider.
- **Queue System**: Use Celery/BullMQ for extraction jobs to handle large files asynchronously without blocking HTTP requests.

