import os
from typing import Optional
from pydantic_settings import BaseSettings
from pydantic import Field

class Settings(BaseSettings):
    # Backend
    APP_NAME: str = "Ollama Webapp MVP"
    APP_ENV: str = "development"
    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000
    FRONTEND_URL: str = "http://localhost:5173"

    # Redis
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: Optional[str] = None

    # LLM
    LLM_PROVIDER: str = "ollama"
    LLM_MODEL_NAME: str = "llama3"
    LLM_API_URL: str = "http://localhost:11434/api/generate"
    LLM_API_KEY: Optional[str] = None
    LLM_MAX_TOKENS: int = 2048
    LLM_TEMPERATURE: float = 0.7

    # Qwen Extraction
    QWEN_MODEL_NAME: str = "qwen-vl-max"
    QWEN_API_URL: str
    QWEN_MAX_TOKENS: int = 4096
    QWEN_DEVICE: str = "cpu"

    # Files
    MAX_FILE_SIZE_MB: int = 10
    UPLOAD_DIR: str = "./uploads"
    TEMP_DIR: str = "./temp"

    # Security
    SESSION_TTL_SECONDS: int = 3600
    DOC_TTL_SECONDS: int = 3600

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True

# Create global settings instance
try:
    settings = Settings()
    
    # Ensure directories exist
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(settings.TEMP_DIR, exist_ok=True)
    
except Exception as e:
    print(f"CRITICAL: Failed to load configuration. Missing environment variables? {e}")
    raise

