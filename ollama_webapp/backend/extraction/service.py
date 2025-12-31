import os
from typing import List
from PIL import Image
from backend.extraction.pdf_utils import convert_pdf_to_images
from backend.extraction.qwen_client import qwen_client
from backend.config import settings

async def process_file(file_path: str, file_type: str) -> str:
    """
    Main entry point for extraction.
    Handles PDF conversion and iterative OCR.
    """
    extracted_text = []

    try:
        if file_type == "application/pdf":
            print(f"Processing PDF: {file_path}")
            images = convert_pdf_to_images(file_path)
            for i, img in enumerate(images):
                print(f"Extracting page {i+1}/{len(images)}...")
                text = await qwen_client.extract_text_from_image(img)
                extracted_text.append(f"--- Page {i+1} ---\n{text}")
        
        elif file_type in ["image/png", "image/jpeg", "image/jpg"]:
            print(f"Processing Image: {file_path}")
            img = Image.open(file_path)
            text = await qwen_client.extract_text_from_image(img)
            extracted_text.append(text)
        
        else:
            raise ValueError(f"Unsupported file type: {file_type}")

        return "\n\n".join(extracted_text)
    
    except Exception as e:
        print(f"Extraction failed: {e}")
        return f"System Error during extraction: {str(e)}"
    finally:
        # Cleanup temp file if needed (the input file_path is usually in temp)
        pass

