from ai.schema_loader import (
    get_database_schema
)

def build_sql_prompt(question: str,history = None):

    history_text = ""

    if history:

        history_text = "\nConversation History:\n"

        for item in history[-2:]:

            history_text += (
                f"\nUser: {item['question']}"
                f"\nPrevious SQL: {item['sql_query']}"
            )

    schema_text = get_database_schema()
    print(get_database_schema())

    prompt = f"""
You are an expert Microsoft SQL Server SQL generator.

Database Schema:
{schema_text}

Business Context:
sales_trans:
- sales_amount = revenue
- profit = profit
- cost = cost
- region = sales region
- department = business department
- business_unit = business unit

online_retail:
- Description = product
- CustomerID = customer
- Quantity = units sold
- UnitPrice = selling price

Rules:
- Generate Microsoft SQL Server SQL only
- Return SQL only
- SELECT queries only
- TOP instead of LIMIT
- DISTINCT before TOP
- Use only tables and columns from schema
- Do not invent tables or columns
- Use JOINs only when required
- Exclude NULL CustomerID for customer analytics
-If the user message is a greeting, casual conversation, thank you, help request, or any question that does not require database information, DO NOT generate SQL.
 For such requests, return exactly:- NON_ANALYTICS_QUERY
Conversation History:
{history_text}

Current Question:
{question}

Follow-up Rules:
- If history exists, preserve previous analytical intent
- For phrases like:
  show only, filter, sort, top, those, them,
  previous result, what about, instead
  modify previous SQL rather than creating a new analysis

Output:
SQL only.
"""
    return prompt


def build_summary_prompt(
    question: str,
    sql_query: str,
    rows
):

    prompt = f"""
User Question:
{question}

SQL Query:
{sql_query}

Query Result:
{rows}

Generate a professional business insight summary.
Keep response concise and readable.
"""

    return prompt

def classify_intent(question):

    prompt = f"""
Classify the user request.

Return only one value:

ANALYTICS
or
GENERAL

Question:
{question}
"""
    return prompt