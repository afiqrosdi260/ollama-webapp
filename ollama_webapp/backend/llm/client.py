import httpx
import json
from typing import AsyncGenerator, List, Dict
from backend.config import settings

class LLMClient:
    def __init__(self):
        self.provider = settings.LLM_PROVIDER
        self.api_url = settings.LLM_API_URL
        self.model = settings.LLM_MODEL_NAME
        self.headers = {"Content-Type": "application/json"}
        if settings.LLM_API_KEY:
            self.headers["Authorization"] = f"Bearer {settings.LLM_API_KEY}"

    async def chat_stream(self, messages: List[Dict[str, str]]) -> AsyncGenerator[str, None]:
        """
        Streams response from LLM.
        Supports generic OpenAI-compatible API (Ollama /v1/chat/completions).
        """
        payload = {
            "model": self.model,
            "messages": messages,
            "stream": True,
            "max_tokens": settings.LLM_MAX_TOKENS,
            "temperature": settings.LLM_TEMPERATURE
        }

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                async with client.stream("POST", self.api_url, headers=self.headers, json=payload) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if line.strip():
                            if line.startswith("data: "):
                                data_str = line[6:]
                                if data_str == "[DONE]":
                                    break
                                try:
                                    data = json.loads(data_str)
                                    # Handle different formats (Ollama native vs OpenAI format)
                                    # OpenAI format: choices[0].delta.content
                                    if "choices" in data:
                                        delta = data["choices"][0].get("delta", {})
                                        if "content" in delta:
                                            yield delta["content"]
                                    # Ollama native format: message.content or response
                                    elif "message" in data:
                                        yield data["message"]["content"]
                                    elif "response" in data:
                                        yield data["response"]
                                except json.JSONDecodeError:
                                    continue
        except Exception as e:
            yield f"\n[Error communicating with LLM: {str(e)}]"

llm_client = LLMClient()

