from fastapi import FastAPI
from starlette.middleware.sessions import SessionMiddleware
from app.core.config import settings
from app.routers import papers, assistant, auth

app = FastAPI()

app.add_middleware(SessionMiddleware,
                secret_key=settings.session_secret_key.get_secret_value(), 
                same_site="lax", 
                https_only=False)

app.include_router(papers.router)
app.include_router(assistant.router)
app.include_router(auth.router)