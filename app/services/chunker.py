from typing import TypedDict
from app.services.pdf_processor import PDFPage

class TextChunk(TypedDict):
    chunk_index: int
    page_number: int
    content: str


def create_chunks(pages: list[PDFPage],chunk_size: int = 1000,overlap: int = 200,) -> list[TextChunk]:
    """
    Split extracted PDF pages into overlapping text chunks.
    Each chunk retains its original PDF page number.
    """

    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive.")

    if overlap < 0 or overlap >= chunk_size:
        raise ValueError("overlap must be non-negative and smaller than chunk_size.")

    chunks: list[TextChunk] = []
    chunk_index = 0

    for page in pages:
        page_number = page["page_number"]
        content = page["content"].strip()

        if not content:
            continue

        start = 0

        while start < len(content):
            end = min(start + chunk_size, len(content))

            chunk_text = content[start:end].strip()

            if chunk_text:
                chunks.append(
                    {
                        "chunk_index": chunk_index,
                        "page_number": page_number,
                        "content": chunk_text,
                    }
                )

                chunk_index += 1

            if end == len(content):
                break
            start = end - overlap

    return chunks