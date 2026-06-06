from sqlalchemy import text

from database import engine


def get_database_schema():

    query = """
    SELECT
        TABLE_SCHEMA,
        TABLE_NAME,
        COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    ORDER BY
        TABLE_NAME,
        ORDINAL_POSITION
    """

    with engine.connect() as connection:

        result = connection.execute(
            text(query)
        )

        rows = result.fetchall()

    tables = {}

    for row in rows:

        table_name = (
            f"{row.TABLE_SCHEMA}."
            f"{row.TABLE_NAME}"
        )

        if table_name not in tables:

            tables[table_name] = []

        tables[table_name].append(
            row.COLUMN_NAME
        )

    schema_text = ""
    ALLOWED_TABLES = {
        "dbo.online_retail",
        "dbo.sales_trans"
    }

    for table, columns in tables.items():
        
        if table not in ALLOWED_TABLES:
            continue

        schema_text += (
            f"\nTable: {table}\n"
        )

        schema_text += (
            "Columns:\n"
        )

        for column in columns:

            schema_text += (
                f"- {column}\n"
            )

        schema_text += "\n"

    return schema_text