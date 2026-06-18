import urllib
from sqlalchemy import create_engine, text

connection_string = urllib.parse.quote_plus(
    f"DRIVER={{ODBC Driver 17 for SQL Server}};"
    f"SERVER=localhost;"
    f"DATABASE=adv_works;"
    f"Trusted_Connection=yes;"
)

engine = create_engine(
    f"mssql+pyodbc:///?odbc_connect={connection_string}"
)

with engine.connect() as conn:
    print("--- LATEST CHAT SESSIONS ---")
    result = conn.execute(text("SELECT TOP 10 id, employee_id, company_id, session_name, created_at FROM chat_sessions ORDER BY id DESC"))
    for row in result:
        print(row)
