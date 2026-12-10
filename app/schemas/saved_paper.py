from pydantic import BaseModel, Field

class SavePaperRequest(BaseModel):
    canonical_arxiv_id: str = Field(min_length=1, max_length=100)