from pydantic import BaseModel, Field

class AssistantSchema(BaseModel):
    query: str = Field(
        min_length=1,
        max_length=200,
        description="Natural-language research question"
    )

class PaperLink(BaseModel):
    title: str
    abstract_url: str
    pdf_url: str | None = None

class AssistantResponse(BaseModel):
    query: str
    report: str
    papers: list[PaperLink]