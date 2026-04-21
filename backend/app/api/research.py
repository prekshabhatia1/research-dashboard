from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.models.research import ResearchReport
from app.services.agent import run_research_agent

router = APIRouter()


class ResearchRequest(BaseModel):
    query: str
    save: bool = True
    tags: list[str] = []


@router.post("/query")
def run_research(
    payload: ResearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Main endpoint — runs the AI agent on the user query.
    The agent decides which tools to call, fetches data, returns structured JSON.
    Result is saved as a report scoped to the user org.
    """
    if not payload.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    try:
        result = run_research_agent(payload.query)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")

    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])

    if payload.save:
        report = ResearchReport(
            title=result.get("title", payload.query[:80]),
            query=payload.query,
            result=result,
            tags=payload.tags,
            user_id=current_user.id,
            org_id=current_user.org_id,   # tenant scoping
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        result["report_id"] = str(report.id)

    return result


@router.get("/history")
def get_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reports = (
        db.query(ResearchReport)
        .filter(ResearchReport.org_id == current_user.org_id)  # tenant scoping
        .order_by(ResearchReport.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id":         str(r.id),
            "title":      r.title,
            "query":      r.query,
            "tags":       r.tags,
            "created_at": r.created_at.isoformat(),
        }
        for r in reports
    ]
