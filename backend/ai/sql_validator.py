import re

# Block dangerous SQL operations
BLOCKED_KEYWORDS = [
    "delete",
    "drop",
    "update",
    "insert",
    "alter",
    "truncate",
    "create",
    "exec",
    "execute",
    "merge"
]

def validate_sql_query(sql_query: str   ):

    # Remove extra spaces
    sql_query = sql_query.strip()

    # Convert to lowercase for checks
    lower_query = sql_query.lower()

    # Rule 1: Only SELECT queries allowed
    if not lower_query.startswith("select"):
        return False, "Only SELECT queries are allowed"

    # Rule 2: Block dangerous keywords
    for keyword in BLOCKED_KEYWORDS:

        # Regex word boundary match
        pattern = rf"\b{keyword}\b"

        if re.search(pattern, lower_query):
            return False, f"{keyword.upper()} operations are not allowed"

    # Rule 3: Prevent multiple SQL statements
    if ";" in sql_query[:-1]:
        return False, "Multiple SQL statements are not allowed"

    # Rule 4: Block SQL comments
    blocked_comment_patterns = [
        "--",
        "/*",
        "*/"
    ]

    for pattern in blocked_comment_patterns:
        if pattern in lower_query:
            return False, "SQL comments are not allowed"

    return True, sql_query


def enforce_row_limit(sql_query: str):

    lower_query = sql_query.lower()

    # Skip if TOP already exists
    if "top" in lower_query:
        return sql_query

    # Handle SELECT DISTINCT
    if lower_query.startswith("select distinct"):

        sql_query = sql_query.replace(
            "SELECT DISTINCT",
            "SELECT DISTINCT TOP 100",
            1
        )

    else:

        sql_query = sql_query.replace(
            "SELECT",
            "SELECT TOP 100",
            1
        )

    return sql_query