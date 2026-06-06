from fastapi import Depends, HTTPException
from auth1.dependencies import get_current_user

def require_roles(allowed_roles: list):
    def role_checker(user):
        user_role = user.get("role")
        if user_role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Access denied")
        return user
    return role_checker

def admin_required(
    user=Depends(get_current_user)
):
    return require_roles(["SUPER_ADMIN", "ADMIN"])(user)

def analyst_required(
    user=Depends(get_current_user)
):
    return require_roles(
        ["SUPER_ADMIN", "ADMIN", "ANALYST"]
    )(user)