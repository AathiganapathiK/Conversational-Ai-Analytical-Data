from fastapi import APIRouter, Depends,HTTPException

from sqlalchemy import text

from database import engine
from auth1.rbac import admin_required
from admin.user_schema import ChangePasswordRequest, CreateUserRequest
from auth1.password_utils import hash_password
from admin.user_schema import UpdateUserRequest, UserStatusRequest
from admin.user_schema import ResetPasswordRequest
from auth1.password_utils import hash_password  



router = APIRouter()

@router.get("/admin/users")
def get_users(
    user=Depends(admin_required)
):

    query = """
    SELECT
        id,
        employee_id,
        full_name,
        official_email,
        department,
        role,
        company,
        is_active,
        created_at
    FROM users
    ORDER BY id
    """

    with engine.connect() as connection:

        result = connection.execute(
            text(query)
        )

        users = [

            dict(row._mapping)

            for row in result.fetchall()
        ]

    return users


@router.post("/admin/users")
def create_user(
    request: CreateUserRequest,
    user=Depends(admin_required)
):  
    check_query = """
SELECT
    username,
    official_email,
    employee_id
FROM users
WHERE
    username = :username
    OR official_email = :official_email
    OR employee_id = :employee_id
""" 
    with engine.connect() as connection:

        existing_user = connection.execute(
            text(check_query),
            {
                "username": request.username,
                "official_email": request.official_email,
                "employee_id": request.employee_id
            }
        ).fetchone()

        if existing_user:
            existing_user = dict(existing_user._mapping)

            if existing_user["username"] == request.username:
                raise HTTPException(
                    status_code=400,
                    detail="Username already exists"
                )

            if existing_user["official_email"] == request.official_email:
                raise HTTPException(
                    status_code=400,
                    detail="Official email already exists"
                )

            if existing_user["employee_id"] == request.employee_id:
                raise HTTPException(
                    status_code=400,
                    detail="Employee ID already exists"
                )
    hashed_password = hash_password(
        request.password
    )

    query = """
    INSERT INTO users
    (
        username,
        password,
        employee_id,
        full_name,
        official_email,
        department,
        role,
        company,
        is_active
    )
    VALUES
    (
        :username,
        :password,
        :employee_id,
        :full_name,
        :official_email,
        :department,
        :role,
        :company,
        1
    )
    """

    with engine.begin() as connection:

        connection.execute(
            text(query),
            {
                "username": request.username,
                "password": hashed_password,
                "employee_id": request.employee_id,
                "full_name": request.full_name,
                "official_email": request.official_email,
                "department": request.department,
                "role": request.role,
                "company": request.company
            }
        )

    return {
        "message": "User created successfully"
    }

@router.put("/admin/users/{user_id}")
def update_user(
    user_id: int,
    request: UpdateUserRequest,
    user=Depends(admin_required)
):

    query = """
    UPDATE users
    SET
        full_name = :full_name,
        department = :department,
        role = :role,
        company = :company,
        location = :location,
        mobile_number = :mobile_number,
        address = :address,
        updated_at = GETDATE()
    WHERE id = :user_id
    """

    with engine.begin() as connection:

        result = connection.execute(
            text(query),
            {
                "full_name": request.full_name,
                "department": request.department,
                "role": request.role,
                "company": request.company,
                "location": request.location,
                "mobile_number": request.mobile_number,
                "address": request.address,
                "user_id": user_id
            }
        )

    if result.rowcount == 0:

        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return {
        "message":
        "User updated successfully"
    }

@router.patch("/admin/users/{user_id}/status")
def update_user_status(
    user_id: int,
    request: UserStatusRequest,
    user=Depends(admin_required)
):

    query = """
    UPDATE users
    SET
        is_active = :is_active,
        updated_at = GETDATE()
    WHERE id = :user_id
    """

    with engine.begin() as connection:

        result = connection.execute(
            text(query),
            {
                "is_active": request.is_active,
                "user_id": user_id
            }
        )

    if result.rowcount == 0:

        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return {
        "message":
        "User status updated successfully"
    }

@router.patch("/admin/users/{user_id}/reset-password")
def reset_password(
    user_id: int,
    request: ResetPasswordRequest,
    user=Depends(admin_required)
):

    hashed_password = hash_password(
        request.temporary_password
    )

    query = """
    UPDATE users
    SET
        password = :password,
        must_change_password = 1,
        updated_at = GETDATE()
    WHERE id = :user_id
    """

    with engine.begin() as connection:

        result = connection.execute(
            text(query),
            {
                "password": hashed_password,
                "user_id": user_id
            }
        )

    if result.rowcount == 0:

        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return {
        "message":
        "Password reset successfully"
    }