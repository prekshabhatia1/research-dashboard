import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from app.core.database import get_db
from app.core.auth import hash_password, verify_password, create_access_token, get_current_user
from app.models.user import User, Organization

router = APIRouter()


# ── Request / Response schemas ────────────────────────

class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    org_name: str        # Creates a new org on signup


class JoinOrgRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    invite_code: str     # Join an existing org via invite code


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


# ── Endpoints ─────────────────────────────────────────

@router.post("/signup", response_model=TokenResponse)
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    """
    Creates a new organization and the first user (admin role).
    The invite_code is auto-generated so others can join later.
    """
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    org = Organization(
        name=payload.org_name,
        invite_code=str(uuid.uuid4())[:8].upper(),  # e.g. "A3F9B2C1"
    )
    db.add(org)
    db.flush()  # Get org.id before creating the user

    user = User(
        email=payload.email,
        name=payload.name,
        hashed_password=hash_password(payload.password),
        role="admin",   # First user in an org is always admin
        org_id=org.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(str(user.id), str(user.org_id), user.role)
    return {"access_token": token, "user": _user_dict(user, org)}


@router.post("/join", response_model=TokenResponse)
def join_org(payload: JoinOrgRequest, db: Session = Depends(get_db)):
    """Join an existing organization using an invite code. Role defaults to analyst."""
    org = db.query(Organization).filter(Organization.invite_code == payload.invite_code).first()
    if not org:
        raise HTTPException(status_code=404, detail="Invalid invite code")

    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=payload.email,
        name=payload.name,
        hashed_password=hash_password(payload.password),
        role="analyst",
        org_id=org.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(str(user.id), str(user.org_id), user.role)
    return {"access_token": token, "user": _user_dict(user, org)}


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    org = db.query(Organization).filter(Organization.id == user.org_id).first()
    token = create_access_token(str(user.id), str(user.org_id), user.role)
    return {"access_token": token, "user": _user_dict(user, org)}


@router.get("/me")
def me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Returns the currently authenticated user's profile."""
    org = db.query(Organization).filter(Organization.id == current_user.org_id).first()
    return _user_dict(current_user, org)


# ── Helper ────────────────────────────────────────────

def _user_dict(user: User, org: Organization) -> dict:
    return {
        "id": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "org_id": str(user.org_id),
        "org_name": org.name,
        "invite_code": org.invite_code,
    }
