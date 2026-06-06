from jose import jwt, JWTError
from passlib.context import CryptContext
from datetime import datetime, timedelta
from sqlalchemy import text
from database import engine

import os
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")

ALGORITHM = "HS256"

pwd_context = CryptContext(
    schemes=["bcrypt_sha256"],
    deprecated="auto"
)

def verify_password(
    plain_password,
    hashed_password
):

    return pwd_context.verify(
        plain_password,
        hashed_password
    )

def authenticate_user(
    username: str,
    password: str
):

    with engine.connect() as connection:

        query = text("""
            SELECT *
            FROM users
            WHERE username = :username
        """)

        result = connection.execute(
            query,
            {"username": username}
        )

        user = result.fetchone()

        if user is None:
            return None

        user = dict(user._mapping)

        if not verify_password(
            password,
            user["password"]
        ):
            return None

        return user
    
def create_access_token(data: dict):

    to_encode = data.copy()

    expire = datetime.utcnow() + timedelta(hours=2)

    to_encode.update({"exp": expire})

    return jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

def verify_token(token: str):
    print("Token: ",token)

    try:

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )
        print("Payload: ",payload)

        return payload

    except JWTError:
        return None