from io import BytesIO
import httpx
from pypdf import PdfReader
from app.core.config import settings
from typing import TypedDict

class PDFPage(TypedDict):
    page_number: int
    content: str

class PDFProcessingError(RuntimeError):
    """Raised when a paper PDF cannot be downloaded or processed."""

async def download_pdf(pdf_url: str) -> bytes:
    """Download a PDF from its URL and return its bytes."""

    headers = {"User-Agent": "DeepSpaceResearchRadar/0.1"}

    try:
        async with httpx.AsyncClient(timeout=settings.arxiv_timeout_seconds,headers=headers, follow_redirects=True,) as client:
            async with client.stream("GET", pdf_url) as response:
                response.raise_for_status()

                content_type = response.headers.get("content-type", "").lower()

                if "application/pdf" not in content_type:
                    raise PDFProcessingError("The requested URL did not return a PDF.")

                content_length = response.headers.get("content-length")

                max_size = 30 * 1024 * 1024  # 30 MB

                if content_length and int(content_length) > max_size:
                    raise PDFProcessingError("The PDF exceeds the maximum allowed size of 30 MB.")

                pdf_bytes = bytearray()

                async for chunk in response.aiter_bytes():
                    pdf_bytes.extend(chunk)

                    if len(pdf_bytes) > max_size:
                        raise PDFProcessingError("The PDF exceeds the maximum allowed size of 30 MB.")

                if not pdf_bytes.startswith(b"%PDF-"):
                    raise PDFProcessingError("The downloaded file is not a valid PDF.")

                return bytes(pdf_bytes)

    except httpx.HTTPStatusError as exc:
        raise PDFProcessingError(f"PDF server returned HTTP {exc.response.status_code}.") from exc

    except httpx.TimeoutException as exc:
        raise PDFProcessingError("PDF download timed out.") from exc

    except httpx.RequestError as exc:
        raise PDFProcessingError("Could not connect to the PDF server.") from exc


def extract_pdf_text(pdf_bytes: bytes) -> list[PDFPage]:
    """Extract text from each PDF page."""

    try:
        reader = PdfReader(BytesIO(pdf_bytes))

        if reader.is_encrypted:
            raise PDFProcessingError("Encrypted PDFs are not supported.")

        pages = []

        for page_number, page in enumerate(reader.pages, start=1):
            text = page.extract_text() or ""

            text = " ".join(text.split())

            if text:
                pages.append(
                    {
                        "page_number": page_number,
                        "content": text,
                    }
                )

        if not pages:
            raise PDFProcessingError("No extractable text was found in this PDF.")

        return pages

    except PDFProcessingError:
        raise

    except Exception as exc:
        raise PDFProcessingError("Could not extract text from the PDF.") from exc


async def process_pdf(pdf_url: str) -> list[PDFPage]:
    """Download a PDF and extract its page-wise text."""

    pdf_bytes = await download_pdf(pdf_url)

    return extract_pdf_text(pdf_bytes)