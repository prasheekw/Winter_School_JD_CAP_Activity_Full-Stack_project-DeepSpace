from fastapi import FastAPI
from app.routers import papers, assistant

app = FastAPI()

app.include_router(papers.router)
app.include_router(assistant.router)