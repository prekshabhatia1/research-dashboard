from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api import auth, research, reports, watchlist, organizations
from app.core.database import engine, Base

# Create all tables on startup (Alembic handles migrations in production)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Research Dashboard API",
    version="1.0.0",
    description="AI-powered investment research platform",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers — each maps to a file in app/api/
app.include_router(auth.router,          prefix="/api/auth",          tags=["auth"])
app.include_router(research.router,      prefix="/api/research",      tags=["research"])
app.include_router(reports.router,       prefix="/api/reports",       tags=["reports"])
app.include_router(watchlist.router,     prefix="/api/watchlist",     tags=["watchlist"])
app.include_router(organizations.router, prefix="/api/organizations", tags=["organizations"])


@app.get("/health")
def health_check():
    return {"status": "ok"}
