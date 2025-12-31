import os
from typing import List, Union
from pdf2image import convert_from_path
from PIL import Image

def convert_pdf_to_images(pdf_path: str) -> List[Image.Image]:
    """
    Converts a PDF file to a list of PIL Images.
    Requires poppler to be installed on the system.
    """
    try:
        images = convert_from_path(pdf_path)
        return images
    except Exception as e:
        print(f"Error converting PDF to images: {e}")
        # Fallback or re-raise
        raise RuntimeError(f"PDF Conversion failed. Is Poppler installed? {e}")

def save_image_temp(image: Image.Image, temp_dir: str, index: int) -> str:
    """Saves a PIL image to a temporary file and returns the path."""
    path = os.path.join(temp_dir, f"page_{index}.png")
    image.save(path, "PNG")
    return path

