from sqlalchemy import text
from database import engine


def save_usage(
    employee_id,
    session_id,
    request_type,
    prompt_tokens,
    completion_tokens,
    total_tokens,
    estimated_cost
):

    query = """
    INSERT INTO user_usage
    (
        employee_id,
        session_id,
        request_type,
        prompt_tokens,
        completion_tokens,
        total_tokens,
        estimated_cost
    )
    VALUES
    (
        :employee_id,
        :session_id,
        :request_type,
        :prompt_tokens,
        :completion_tokens,
        :total_tokens,
        :estimated_cost
    )
    """

    with engine.begin() as connection:

        connection.execute(
            text(query),
            {
                "employee_id": employee_id,
                "session_id": session_id,
                "request_type": request_type,
                "prompt_tokens": prompt_tokens,
                "completion_tokens": completion_tokens,
                "total_tokens": total_tokens,
                "estimated_cost": estimated_cost
            }
        )
    