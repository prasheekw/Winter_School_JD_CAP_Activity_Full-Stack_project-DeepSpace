from fastapi import FastAPI
from starlette.middleware.sessions import SessionMiddleware
from app.core.config import settings
from app.routers import papers, assistant, auth, saved_papers, rag
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(SessionMiddleware,
                secret_key=settings.session_secret_key.get_secret_value(), 
                same_site="lax", 
                https_only=settings.cookie_secure)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://deepspace-ruby.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(papers.router)
app.include_router(assistant.router)
app.include_router(auth.router)
app.include_router(saved_papers.router)
app.include_router(rag.router)