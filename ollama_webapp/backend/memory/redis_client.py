import json
from typing import List, Dict, Optional
import redis
from backend.config import settings

class RedisClient:
    def __init__(self):
        self.client = redis.Redis(
            host=settings.REDIS_HOST,
            port=settings.REDIS_PORT,
            db=settings.REDIS_DB,
            password=settings.REDIS_PASSWORD,
            decode_responses=True
        )

    def is_alive(self) -> bool:
        try:
            return self.client.ping()
        except redis.ConnectionError:
            return False

    def add_message(self, session_id: str, role: str, content: str):
        key = f"chat:{session_id}"
        message = json.dumps({"role": role, "content": content})
        self.client.rpush(key, message)
        self.client.expire(key, settings.SESSION_TTL_SECONDS)

    def get_chat_history(self, session_id: str) -> List[Dict[str, str]]:
        key = f"chat:{session_id}"
        messages = self.client.lrange(key, 0, -1)
        return [json.loads(m) for m in messages]

    def save_document_context(self, session_id: str, text: str):
        """Saves extracted document text to be used as context."""
        key = f"doc:{session_id}"
        # We append to existing context if multiple files are uploaded
        existing = self.client.get(key)
        if existing:
            new_text = existing + "\n\n" + text
        else:
            new_text = text
            
        self.client.set(key, new_text)
        self.client.expire(key, settings.DOC_TTL_SECONDS)

    def get_document_context(self, session_id: str) -> Optional[str]:
        key = f"doc:{session_id}"
        return self.client.get(key)

    def clear_session(self, session_id: str):
        self.client.delete(f"chat:{session_id}")
        self.client.delete(f"doc:{session_id}")

# Global instance
redis_client = RedisClient()

