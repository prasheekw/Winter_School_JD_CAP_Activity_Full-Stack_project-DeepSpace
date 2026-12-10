from fastapi import APIRouter, HTTPException, Depends
from app.core.dependencies import get_current_user
from app.schemas.assistant import AssistantSchema, AssistantResponse, PaperLink
from app.services.query import understand_query
from app.services.arxiv import search_papers, ArxivServiceError
from app.services.report import generate_report

router = APIRouter(prefix="/assistant", tags=["Assistant"], dependencies=[Depends(get_current_user)])

@router.post("/ask", response_model=AssistantResponse)
async def ask_assistant(request: AssistantSchema):
    query = request.query.strip()

    if not query:
        raise HTTPException(status_code=400, detail="Search Query cannot be empty")

    try:
        interpretation = await understand_query(query)

        search_query = interpretation.get("search_query")

        if not isinstance(search_query, str) or not search_query.strip():
            raise ValueError("Invalid search query returned by Groq.")

        search_query = search_query.strip()

        print("Original query:", query)
        print("Groq search query:", search_query)

    except Exception as exe:
        print(f"Query understanding failed: {exe}")
        search_query = query

    try:
        print("Sending query to arXiv:", search_query)
        #retrieve papers from arxiv api
        paper_result = await search_papers(query=search_query, page_size=5, max_results=5) # pyright: ignore[reportArgumentType]

        papers= paper_result.papers
        if not papers:
            return AssistantResponse(
                query=query,
                report="No relevant research papers were found for your query. Try using different scientific keywords.",
                papers=[]
            )

    
    except ArxivServiceError as exe:
        raise HTTPException(status_code=exe.status_code, detail=str(exe)) from exe

    #prepare paper links for response
    paper_links=[]

    for paper in papers:
        
        title = paper.get("title")
        abstract_url = paper.get("abstract_url")
        pdf_url = paper.get("pdf_url")

        if not isinstance(title, str):
            raise ValueError("Invalid paper title.")
         
        if not isinstance(abstract_url, str):
            raise ValueError("Invalid paper abstract URL.")

        if pdf_url is not None and not isinstance(pdf_url, str):
            raise ValueError("Invalid paper PDF URL.")

        paper_links.append(
              PaperLink(
                   title=title,
                   abstract_url=abstract_url,
                   pdf_url=pdf_url
              )
         )

    #Generate research report using Groq with Gemini fallback
    try:
        report = await generate_report(
            query=query,
            papers=papers,
        )

    except Exception as exe:
        print(f"Report generation failed: {exe}")

        report = (
            "Research papers were retrieved successfully, "
            "but report generation is temporarily unavailable. "
            "Please try again later."
        )

    return AssistantResponse(
        query=query,
        report=report,
        papers=paper_links,
    )