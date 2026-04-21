from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.models.research import ResearchReport

router = APIRouter()


class UpdateReportRequest(BaseModel):
    title: Optional[str] = None
    tags:  Optional[list[str]] = None


@router.get("/")
def list_reports(
    tag: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns all saved reports scoped to the user org.
    org_id filter ensures Org A never sees Org B reports.
    """
    q = db.query(ResearchReport).filter(
        ResearchReport.org_id == current_user.org_id
    )
    if tag:
        q = q.filter(ResearchReport.tags.contains([tag]))
    if search:
        q = q.filter(
            ResearchReport.title.ilike(f"%{search}%") |
            ResearchReport.query.ilike(f"%{search}%")
        )
    reports = q.order_by(ResearchReport.created_at.desc()).all()
    return [_serialize(r) for r in reports]


@router.get("/meta/tags")
def list_tags(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reports = db.query(ResearchReport).filter(
        ResearchReport.org_id == current_user.org_id
    ).all()
    all_tags = set()
    for r in reports:
        if r.tags:
            all_tags.update(r.tags)
    return sorted(list(all_tags))


@router.get("/{report_id}")
def get_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = _get_or_404(report_id, current_user.org_id, db)
    return _serialize(report, include_result=True)


@router.patch("/{report_id}")
def update_report(
    report_id: str,
    payload: UpdateReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = _get_or_404(report_id, current_user.org_id, db)
    if payload.title is not None:
        report.title = payload.title
    if payload.tags is not None:
        report.tags = payload.tags
    db.commit()
    db.refresh(report)
    return _serialize(report, include_result=True)


@router.delete("/{report_id}")
def delete_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = _get_or_404(report_id, current_user.org_id, db)
    db.delete(report)
    db.commit()
    return {"deleted": True, "id": report_id}


def _get_or_404(report_id: str, org_id, db: Session) -> ResearchReport:
    report = db.query(ResearchReport).filter(
        ResearchReport.id == report_id,
        ResearchReport.org_id == org_id,
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


def _serialize(report: ResearchReport, include_result: bool = False) -> dict:
    data = {
        "id":         str(report.id),
        "title":      report.title,
        "query":      report.query,
        "tags":       report.tags or [],
        "created_at": report.created_at.isoformat(),
        "updated_at": report.updated_at.isoformat(),
    }
    if include_result:
        data["result"] = report.result
    return data
