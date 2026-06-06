from fastapi import FastAPI, Depends
from sqlalchemy import text
from auth1.rbac import require_roles
from auth1.rbac import (analyst_required,admin_required)
from auth1.dependencies import (get_current_user)
from auth1.password_utils import hash_password
from database import engine
import os,json,time
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware
from auth import (authenticate_user, create_access_token, verify_token, verify_password)
from fastapi.security import HTTPBearer
from fastapi import HTTPException
from ai.sql_validator import (validate_sql_query,enforce_row_limit)
from ai.prompt_builder import (build_sql_prompt, build_summary_prompt)
from ai.intent_classifier import (classify_intent)
from ai.ai_service import (generate_sql_query,generate_business_summary)
from ai.general_chat import ( generate_general_response )
from services.conversation_memory import (get_history,add_exchange)
from services.query_history_service import (save_query_history)
from services.usage_tracking_service import (save_usage)
from fastapi.responses import StreamingResponse
from services.export_service import (create_excel_report)
from security.rls_injector import (apply_rls)
from security.cls_validator import (validate_cls)
from admin.user_management import router as admin_router
from admin.user_schema import ChangePasswordRequest
from chat.chat_sessions import (router as chat_router)   
from services.conversation_memory import (get_history,add_exchange)


######################################################################################################################################
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()


def save_chat_message(
    session_id,
    role,
    message_text,
    sql_query=None,
    business_summary=None,
    result_data=None
):
    with engine.begin() as connection:
        connection.execute(
            text("""
            INSERT INTO chat_messages
            (
                session_id,
                role,
                message_text,
                sql_query,
                business_summary,
                result_data
            )
            VALUES
            (
                :session_id,
                :role,
                :message_text,
                :sql_query,
                :business_summary,
                :result_data
            )
            """),
            {
                "session_id": session_id,
                "role": role,
                "message_text": message_text,
                "sql_query": sql_query,
                "business_summary": business_summary,
                "result_data": result_data
            }
        )
######################################################################################################################################

@app.get("/")
def home():
    return {"message": "Retail AI Backend Running"}

######################################################################################################################################

@app.post("/login")
def login(username: str, password: str):

    user = authenticate_user(
        username,
        password
    )

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    if not user["is_active"]:
        raise HTTPException(
            status_code=403,
            detail="User account is inactive. Contact your Admin"
        )
        


    token = create_access_token(
        data={
            "sub": str(user["username"]),
            "employee_id": str(user["employee_id"]),
            "role": str(user["role"]),
            "department": str(user["department"]),
            "company": str(user["company"])
        }
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "employee_id": user["employee_id"],
            "official_email": user["official_email"],
            "full_name": user["full_name"],
            "role": user["role"],
            "department": user["department"],
            "company": user["company"],
            "must_change_password":
                user["must_change_password"]
        }
    }
######################################################################################################################################


@app.get("/ask")
def ask_question(
    question: str,
    session_id: int,
    user = Depends(analyst_required)
):
    
    with engine.begin() as connection:

        connection.execute(
            text("""
            INSERT INTO chat_messages
            (
                session_id,
                role,
                message_text
            )
            VALUES
            (
                :session_id,
                'USER',
                :message_text
            )
            """),
            {
                "session_id":
                    session_id,

                "message_text":
                    question
            }
        )


    # if not is_analytics_query(
    #     question
    # ):

    #     response_text = (
    #         generate_general_response(
    #             question
    #         )
    #     )

    #     save_chat_message(
    #         session_id=session_id,
    #         role="ASSISTANT",
    #         message_text=response_text,
    #         sql_query=None,
    #         business_summary=None
    #     )

    #     return {
    #         "type": "GENERAL",
    #         "message": response_text
    #     }
    intent = classify_intent(
        question
    )

    print("Intent =", intent)

    if intent == "GENERAL":

        response_text = (
            generate_general_response(
                question
            )
        )

        save_chat_message(
            session_id=session_id,
            role="ASSISTANT",
            message_text=response_text,
            sql_query=None,
            business_summary=None
        )

        return {
            "type": "GENERAL",
            "message": response_text
        }
        
    history = get_history(
        user["employee_id"],
        str(session_id)
    )

    sql_response = generate_sql_query(
        question,
        history
    )

    sql_query = sql_response[
        "sql_query"
    ]

    sql_usage = sql_response[
        "usage"
    ]

    save_usage(
        user["employee_id"],
        session_id,
        "SQL_GENERATION",
        sql_usage.prompt_tokens,
        sql_usage.completion_tokens,
        sql_usage.total_tokens,
        0
    )
    # CLS validation

    is_allowed, message = validate_cls(
        sql_query,
        user["role"]
    )

    if not is_allowed:

        save_query_history(
            user["employee_id"],
            session_id,
            question,
            sql_query,
            "CLS_BLOCKED",
            0
        )

        return {
            "error": message
        }

    # RLS injection

    sql_query = apply_rls(
        sql_query,
        user["department"]
    )

    # Validate SQL query
    is_valid, validation_message = validate_sql_query(sql_query)

    if not is_valid:

        save_query_history(
            user["employee_id"],
            session_id,
            question,
            sql_query,
            "SQL_VALIDATION_FAILED",
            0
        )

        return {
            "error": validation_message
        }

    # Enforce TOP limit
    sql_query = enforce_row_limit(sql_query)
    start_time = time.time()
    try:

        with engine.connect() as connection:
            result = connection.execute(text(sql_query))

            rows = [
                dict(row._mapping)
                for row in result.fetchall()
            ]


            summary_prompt = build_summary_prompt(question, sql_query, rows)

            summary_response = generate_business_summary(question, sql_query, rows)

            business_summary = summary_response["summary"]

            summary_usage = summary_response["usage"]

            save_usage(
                user["employee_id"],
                session_id,
                "SUMMARY_GENERATION",
                summary_usage.prompt_tokens,
                summary_usage.completion_tokens,
                summary_usage.total_tokens,
                0
            )

            execution_time = round( time.time() - start_time, 2)

            result_data = json.dumps(
                rows,
                default=str
            )


            with engine.begin() as connection:

                connection.execute(
                    text("""
                    INSERT INTO chat_messages
                    (
                        session_id,
                        role,
                        message_text,
                        sql_query,
                        business_summary,
                        result_data
                         
                    )
                    VALUES
                    (
                        :session_id,
                        'ASSISTANT',
                        :message_text,
                        :sql_query,
                        :business_summary,
                        :result_data
                    )
                    """),
                    {
                        "session_id":
                            session_id,

                        "message_text":
                            business_summary,

                        "sql_query":
                            sql_query,

                        "business_summary":
                            business_summary,

                        "result_data":
                            result_data
                    }
                )

            add_exchange(
                user["employee_id"],
                question,
                sql_query,
                str(session_id)
            )


            save_query_history(
                user["employee_id"],
                session_id,
                question,
                sql_query,
                "SUCCESS",
                execution_time
            )

        return {
            "sql_query": sql_query,
            "data": rows,
            "business_summary": business_summary

        }

    except Exception as e:

        save_query_history(
            user["employee_id"],
            session_id,
            question,
            sql_query,
            "FAILED",
            0
        )

        return {
            "error": str(e)
        }
######################################################################################################################################

@app.post("/export-excel")
def export_excel(
    payload: dict,
    user = Depends(get_current_user)
):

    excel_file = create_excel_report(
        payload["question"],
        payload["summary"],
        payload["data"]
    )

    return StreamingResponse(
        excel_file,
        media_type=(
            "application/vnd.openxmlformats-"
            "officedocument.spreadsheetml.sheet"
        ),
        headers={
            "Content-Disposition":
            "attachment; filename=analytics_report.xlsx"
        }
    )
######################################################################################################################################
""" GET - /admin/users Get Users
POST - /admin/users Create User
PUT - /admin/users/{user_id} Update User
PATCH - /admin/users/{user_id}/status Update User Status
"""

app.include_router(admin_router)
app.include_router(chat_router)

######################################################################################################################################

@app.post("/change-password")
def change_password(
    request: ChangePasswordRequest
):

    hashed_password = hash_password(
        request.new_password
    )

    query = """
    UPDATE users
    SET
        password = :password,
        must_change_password = 0,
        updated_at = GETDATE()
    WHERE employee_id = :employee_id
    """

    with engine.begin() as connection:

        result = connection.execute(
            text(query),
            {
                "password": hashed_password,
                "employee_id":
                request.employee_id
            }
        )

    if result.rowcount == 0:

        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return {
        "message":
        "Password changed successfully"
    }
######################################################################################################################################

@app.get("/profile")
def get_profile(
    user=Depends(get_current_user)
):

    with engine.connect() as connection:

        query = text("""
            SELECT
                employee_id,
                full_name,
                official_email,
                company,
                department,
                role,
                location,
                mobile_number,
                address
            FROM users
            WHERE username = :username
        """)

        result = connection.execute(
            query,
            {
                "username":
                user["sub"]
            }
        )

        profile = result.fetchone()

        return dict(profile._mapping)
######################################################################################################################################
    
@app.put("/profile")
def update_profile(
    payload: dict,
    user=Depends(get_current_user)
):

    with engine.begin() as connection:

        query = text("""
            UPDATE users
            SET
                mobile_number = :mobile_number,
                address = :address
            WHERE username = :username
        """)

        connection.execute(
            query,
            {
                "mobile_number":
                    payload["mobile_number"],

                "address":
                    payload["address"],

                "username":
                    user["sub"]
            }
        )

    return {
        "message":
        "Profile updated successfully"
    }
######################################################################################################################################

@app.get("/test-rls")
def test_rls(
    user=Depends(analyst_required)
):

    sql_query = """
    SELECT *
    FROM sales_trans
    """

    sql_query = apply_rls(
        sql_query,
        user["department"]
    )

    with engine.connect() as connection:

        result = connection.execute(
            text(sql_query)
        )

        rows = [
            dict(row._mapping)
            for row in result.fetchall()
        ]
    print(user)

    return {
        "department": user["department"],
        "role": user["role"],
        "final_sql": sql_query,
        "row_count": len(rows),
        "sample_rows": rows[:5]
    }

######################################################################################################################################

@app.get("/test-cls")
def test_cls(
    user=Depends(
        analyst_required
    )
):

    sql_query = """
    SELECT
        transaction_id,
        sales_amount
    FROM sales_trans
    """

    is_allowed, message = validate_cls(
        sql_query,
        user["role"]
    )

    if not is_allowed:

        save_query_history(
            user["employee_id"],
            0,
            "test_cls",
            sql_query,
            "CLS_BLOCKED",
            0
        )

        return {
            "error": message
        }
    
    with engine.connect() as connection:

        result = connection.execute(
            text(sql_query)
        )

        rows = [
            dict(row._mapping)
            for row in result.fetchall()
        ]

    return {

        "role":
            user["role"],

        "sample_rows":
            rows[:5]
    }

###################################################################################################################################### 

@app.get("/memory")
def view_memory(
    user=Depends(
        analyst_required
    )
):

    return get_history(
        user["employee_id"],
        "default"
    )


@app.get("/query-history")
def get_query_history(
    user=Depends(get_current_user)
):

    query = """
    SELECT
        id,
        session_id,
        question,
        sql_query,
        execution_status,
        execution_time,
        created_at
    FROM user_queries
    WHERE employee_id = :employee_id
    ORDER BY created_at DESC
    """

    with engine.connect() as connection:

        result = connection.execute(
            text(query),
            {
                "employee_id":
                    user["employee_id"]
            }
        )

        rows = [
            dict(row._mapping)
            for row in result.fetchall()
        ]

    return rows


@app.get(
    "/query-history/{session_id}"
)
def get_session_query_history(
    session_id: int,
    user=Depends(
        get_current_user
    )
):

    query = """
    SELECT
        id,
        question,
        sql_query,
        execution_status,
        execution_time,
        created_at
    FROM user_queries
    WHERE
        employee_id = :employee_id
        AND session_id = :session_id
    ORDER BY created_at DESC
    """

    with engine.connect() as connection:

        result = connection.execute(
            text(query),
            {
                "employee_id":
                    user["employee_id"],

                "session_id":
                    session_id
            }
        )

        rows = [
            dict(row._mapping)
            for row in result.fetchall()
        ]

    return rows