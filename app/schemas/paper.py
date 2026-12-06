from pydantic import BaseModel, ConfigDict
from datetime import datetime

class PaperRead(BaseModel):
    arxiv_id: str
    versioned_id: str
    version_number: int
    title: str
    abstract: str
    authors: list[str]
    published: datetime
    updated: datetime
    categories: list[str]
    primary_category: str | None
    abstract_url: str
    pdf_url: str | None

    model_config = ConfigDict(from_attributes=True)

class PaperSearchResponse(BaseModel):
    total_results: int
    page: int
    page_size: int
    total_pages: int
    papers: list[PaperRead]