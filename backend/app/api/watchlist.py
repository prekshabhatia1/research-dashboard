from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.models.research import WatchlistItem

router = APIRouter()


class AddWatchlistRequest(BaseModel):
    ticker: str
    company_name: str


@router.get("/")
def get_watchlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Returns watchlist items scoped to the current user (not whole org)."""
    items = db.query(WatchlistItem).filter(
        WatchlistItem.user_id == current_user.id
    ).order_by(WatchlistItem.added_at.desc()).all()
    return [_serialize(i) for i in items]


@router.post("/")
def add_to_watchlist(
    payload: AddWatchlistRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Prevent duplicates
    existing = db.query(WatchlistItem).filter(
        WatchlistItem.user_id == current_user.id,
        WatchlistItem.ticker  == payload.ticker.upper(),
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already in watchlist")

    item = WatchlistItem(
        ticker=payload.ticker.upper(),
        company_name=payload.company_name,
        user_id=current_user.id,
        org_id=current_user.org_id,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize(item)


@router.delete("/{item_id}")
def remove_from_watchlist(
    item_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = db.query(WatchlistItem).filter(
        WatchlistItem.id      == item_id,
        WatchlistItem.user_id == current_user.id,  # user can only delete their own
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    db.delete(item)
    db.commit()
    return {"deleted": True, "id": item_id}


def _serialize(item: WatchlistItem) -> dict:
    return {
        "id":           str(item.id),
        "ticker":       item.ticker,
        "company_name": item.company_name,
        "added_at":     item.added_at.isoformat(),
    }
