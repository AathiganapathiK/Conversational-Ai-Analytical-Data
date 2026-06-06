from sqlalchemy import create_engine

DATABASE_URL = (
    "mssql+pyodbc://@localhost/retail_ai"
    "?driver=ODBC+Driver+17+for+SQL+Server"
    "&trusted_connection=yes"
)

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10
)