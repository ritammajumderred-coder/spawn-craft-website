import os
import secrets
import requests as http_requests
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Request, Response, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from core import (db, new_id, now_iso, hash_password, verify_password,
                  create_access_token, set_auth_cookies, get_current_user)

router = APIRouter(prefix="/api/auth", tags=["auth"])


class RegisterBody(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginBody(BaseModel):
    email: EmailStr
    password: str


def public_user(u):
    return {k: u.get(k) for k in ["id", "email", "name", "role", "phone", "picture", "addresses"]}


@router.post("/register")
async def register(body: RegisterBody, response: Response):
    email = body.email.lower().strip()
    if len(body.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "An account with this email already exists")
    user = {"id": new_id(), "email": email, "name": body.name.strip(), "role": "customer",
            "password_hash": hash_password(body.password), "phone": "", "addresses": [],
            "created_at": now_iso()}
    await db.users.insert_one(dict(user))
    set_auth_cookies(response, create_access_token(user["id"], email))
    return public_user(user)


@router.post("/login")
async def login(body: LoginBody, request: Request, response: Response):
    email = body.email.lower().strip()
    identifier = f"{request.client.host}:{email}"
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= 5:
        locked_at = datetime.fromisoformat(attempt["last_at"])
        if datetime.now(timezone.utc) - locked_at < timedelta(minutes=15):
            raise HTTPException(429, "Too many failed attempts. Try again in 15 minutes.")
        await db.login_attempts.delete_one({"identifier": identifier})
    user = await db.users.find_one({"email": email})
    if not user or not user.get("password_hash") or not verify_password(body.password, user["password_hash"]):
        await db.login_attempts.update_one({"identifier": identifier},
                                           {"$inc": {"count": 1}, "$set": {"last_at": now_iso()}}, upsert=True)
        raise HTTPException(401, "Invalid email or password")
    await db.login_attempts.delete_one({"identifier": identifier})
    set_auth_cookies(response, create_access_token(user["id"], email))
    return public_user(user)


@router.post("/session")
async def google_session(request: Request, response: Response):
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(400, "session_id required")
    resp = http_requests.get("https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                             headers={"X-Session-ID": session_id}, timeout=30)
    if resp.status_code != 200:
        raise HTTPException(401, "Invalid session")
    data = resp.json()
    email = data["email"].lower()
    user = await db.users.find_one({"email": email})
    if not user:
        user = {"id": new_id(), "email": email, "name": data.get("name", ""), "role": "customer",
                "picture": data.get("picture", ""), "phone": "", "addresses": [], "created_at": now_iso()}
        await db.users.insert_one(dict(user))
    else:
        await db.users.update_one({"email": email}, {"$set": {"picture": data.get("picture", "")}})
    expires = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
    await db.user_sessions.insert_one({"id": new_id(), "user_id": user["id"],
                                       "session_token": data["session_token"], "expires_at": expires,
                                       "created_at": now_iso()})
    response.set_cookie("session_token", data["session_token"], httponly=True, secure=True,
                        samesite="none", max_age=604800, path="/")
    return public_user(user)


@router.post("/logout")
async def logout(request: Request, response: Response):
    st = request.cookies.get("session_token")
    if st:
        await db.user_sessions.delete_one({"session_token": st})
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("session_token", path="/")
    return {"success": True}


@router.get("/me")
async def me(user=Depends(get_current_user)):
    return public_user(user)


@router.post("/forgot-password")
async def forgot_password(request: Request):
    body = await request.json()
    email = (body.get("email") or "").lower().strip()
    user = await db.users.find_one({"email": email})
    if user:
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": token, "email": email, "used": False,
            "expires_at": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()})
        print(f"[PASSWORD RESET] token for {email}: {token}")
    return {"message": "If the email exists, a reset link has been generated."}


@router.post("/reset-password")
async def reset_password(request: Request):
    body = await request.json()
    token, password = body.get("token"), body.get("password", "")
    rec = await db.password_reset_tokens.find_one({"token": token, "used": False})
    if not rec or datetime.fromisoformat(rec["expires_at"]) < datetime.now(timezone.utc):
        raise HTTPException(400, "Invalid or expired reset token")
    if len(password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")
    await db.users.update_one({"email": rec["email"]}, {"$set": {"password_hash": hash_password(password)}})
    await db.password_reset_tokens.update_one({"token": token}, {"$set": {"used": True}})
    return {"message": "Password reset successful"}
