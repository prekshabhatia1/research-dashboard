from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.auth import get_current_user, require_admin
from app.models.user import User, Organization

router = APIRouter()


@router.get("/my-org")
def get_my_org(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Returns the current user's org info including the invite code (admin only sees it in UI)."""
    org = db.query(Organization).filter(Organization.id == current_user.org_id).first()
    members = db.query(User).filter(User.org_id == current_user.org_id).all()
    return {
        "id": str(org.id),
        "name": org.name,
        "invite_code": org.invite_code if current_user.role == "admin" else None,
        "members": [
            {"id": str(u.id), "name": u.name, "email": u.email, "role": u.role}
            for u in members
        ],
    }
