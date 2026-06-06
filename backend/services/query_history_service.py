from sqlalchemy import text

from database import engine


def save_query_history(
    employee_id,
    session_id,
    question,
    sql_query,
    execution_status,
    execution_time
):

    query = """
    INSERT INTO user_queries
    (
        employee_id,
        session_id,
        question,
        sql_query,
        execution_status,
        execution_time
    )
    VALUES
    (
        :employee_id,
        :session_id,
        :question,
        :sql_query,
        :execution_status,
        :execution_time
    )
    """

    with engine.begin() as connection:

        connection.execute(
            text(query),
            {
                "employee_id":
                    employee_id,

                "session_id":
                    session_id,

                "question":
                    question,

                "sql_query":
                    sql_query,

                "execution_status":
                    execution_status,

                "execution_time":
                    execution_time
            }
        )