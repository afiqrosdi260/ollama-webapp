from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.config import settings
from backend.api.routes import router
from backend.memory.redis_client import redis_client

app = FastAPI(
    title=settings.APP_NAME,
    description="Backend for Ollama-like Web App",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For MVP/Dev. In prod use settings.FRONTEND_URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(router, prefix="/api")

@app.on_event("startup")
async def startup_event():
    if not redis_client.is_alive():
        print("WARNING: Redis is not reachable!")
    else:
        print("Redis connected successfully.")

@app.get("/health")
async def health_check():
    return {"status": "ok", "redis": redis_client.is_alive()}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "backend.main:app", 
        host=settings.BACKEND_HOST, 
        port=settings.BACKEND_PORT, 
        reload=(settings.APP_ENV == "development")
    )

