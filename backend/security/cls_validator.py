FORBIDDEN_COLUMNS = {"ANALYST": ["profit","cost"]}
def validate_cls(
    sql_query,
    role
):
    forbidden = FORBIDDEN_COLUMNS.get(role,[])
    sql_lower = sql_query.lower()
    for column in forbidden:
        if column.lower() in sql_lower:
            return (
                False,
                f"Access denied for column: {column}"
            )
    return True, ""