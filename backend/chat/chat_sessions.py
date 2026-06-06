from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from sqlalchemy import text

from database import engine

from auth1.dependencies import (
    get_current_user
)

from chat.chat_schema import (
    CreateSessionRequest,
    UpdateSessionRequest
)

router = APIRouter()



@router.post("/chat-sessions")
def create_chat_session(
    request: CreateSessionRequest,
    user=Depends(
        get_current_user
    )
):

    query = """
    INSERT INTO chat_sessions
    (
        employee_id,
        session_name
    )
    OUTPUT INSERTED.id
    VALUES
    (
        :employee_id,
        :session_name
    )
    """

    with engine.begin() as connection:

        session_id = connection.execute(
            text(query),
            {
                "employee_id":
                    user["employee_id"],

                "session_name":
                    request.session_name
            }
        ).scalar()

    return {
        "id": session_id,
        "session_name":
            request.session_name
    }



@router.get("/chat-sessions")
def get_chat_sessions(
    user=Depends(
        get_current_user
    )
):

    query = """
    SELECT
        cs.id,
        cs.session_name,
        cs.created_at,
        cs.updated_at
    FROM chat_sessions cs
    WHERE
        cs.employee_id = :employee_id

        AND EXISTS
        (
            SELECT 1
            FROM chat_messages cm
            WHERE cm.session_id = cs.id
        )

    ORDER BY cs.updated_at DESC
    """

    with engine.connect() as connection:

        result = connection.execute(
            text(query),
            {
                "employee_id":
                    user["employee_id"]
            }
        )

        sessions = [

            dict(row._mapping)

            for row in result.fetchall()
        ]

    return sessions


@router.put("/chat-sessions/{session_id}")
def rename_chat_session(
    session_id: int,
    request: UpdateSessionRequest,
    user=Depends(
        get_current_user
    )
):

    query = """
    UPDATE chat_sessions
    SET
        session_name = :session_name,
        updated_at = GETDATE()
    WHERE
        id = :session_id
        AND employee_id = :employee_id
    """

    with engine.begin() as connection:

        result = connection.execute(
            text(query),
            {
                "session_name":
                    request.session_name,

                "session_id":
                    session_id,

                "employee_id":
                    user["employee_id"]
            }
        )

    if result.rowcount == 0:

        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    return {
        "message":
        "Session renamed successfully"
    }


@router.delete(
    "/chat-sessions/{session_id}"
)
def delete_chat_session(
    session_id: int,
    user=Depends(
        get_current_user
    )
):

    with engine.begin() as connection:

        connection.execute(
            text("""
            DELETE
            FROM chat_messages
            WHERE session_id = :session_id
            """),
            {
                "session_id":
                    session_id
            }
        )

        result = connection.execute(
            text("""
            DELETE
            FROM chat_sessions
            WHERE
                id = :session_id
                AND employee_id = :employee_id
            """),
            {
                "session_id":
                    session_id,

                "employee_id":
                    user["employee_id"]
            }
        )

    if result.rowcount == 0:

        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    return {
        "message":
        "Session deleted successfully"
    }


@router.get(
    "/chat-sessions/{session_id}/messages"
)
def get_session_messages(
    session_id: int,
    user=Depends(
        get_current_user
    )
):
    session_check = """
    SELECT id
    FROM chat_sessions
    WHERE
        id = :session_id
        AND employee_id = :employee_id
    """

    query = """
    SELECT
        id,
        role,
        message_text,
        sql_query,
        business_summary,
        result_data,
        created_at
    FROM chat_messages
    WHERE session_id = :session_id
    ORDER BY created_at
    """

    with engine.connect() as connection:

        session_result = connection.execute(
            text(session_check),
            {
                "session_id": session_id,
                "employee_id": user["employee_id"]
            }
        )

        if not session_result.fetchone():
            raise HTTPException(
                status_code=404,
                detail="Session not found"
            )

        result = connection.execute(
            text(query),
            {
                "session_id":
                    session_id
            }
        )

        messages = [

            dict(row._mapping)

            for row in result.fetchall()
        ]

    return messages