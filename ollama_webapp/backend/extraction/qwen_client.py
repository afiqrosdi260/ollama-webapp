import base64
import httpx
import json
from PIL import Image
from io import BytesIO
from backend.config import settings

class QwenClient:
    def __init__(self):
        self.api_url = settings.QWEN_API_URL
        self.model = settings.QWEN_MODEL_NAME
        # If API Key is needed, add headers
        self.headers = {"Content-Type": "application/json"}
        # Some setups might need Authorization header if protected

    def _encode_image(self, image: Image.Image) -> str:
        buffered = BytesIO()
        image.save(buffered, format="PNG")
        return base64.b64encode(buffered.getvalue()).decode("utf-8")

    async def extract_text_from_image(self, image: Image.Image) -> str:
        base64_image = self._encode_image(image)
        
        system_prompt = (
            "You are a document OCR and layout extraction AI.\n"
            "Extract all readable text from the provided document image.\n"
            "Preserve headings, paragraphs, tables, and bullet points.\n"
            "Do NOT summarize.\n"
            "Output VALID JSON only."
        )

        # Payload structure for OpenAI-compatible vision API
        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": "Extract text from this image."},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/png;base64,{base64_image}"
                            }
                        }
                    ]
                }
            ],
            "max_tokens": settings.QWEN_MAX_TOKENS
        }

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(self.api_url, headers=self.headers, json=payload)
                response.raise_for_status()
                result = response.json()
                
                # Handling standard OpenAI response format
                content = result["choices"][0]["message"]["content"]
                return content
        except Exception as e:
            print(f"Error calling Qwen API: {e}")
            # For MVP, returning error string or empty
            return f"[Error extracting text: {str(e)}]"

qwen_client = QwenClient()

