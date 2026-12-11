from pydantic import BaseModel, Field

class RAGAskRequest(BaseModel):
    query: str = Field(
        min_length=1,
        max_length=200,
        description="Question about the user's saved research papers",
    )

class RAGSource(BaseModel):
    title: str
    arxiv_id: str
    page_number: int | None = None


class RAGAskResponse(BaseModel):
    query: str
    answer: str
    sources: list[RAGSource]


class RAGIngestResponse(BaseModel):
    message: str
    saved_paper_id: int
    arxiv_id: str
    chunks_processed: int