from ai.schema_loader import (
    get_database_schema
)
from services.schema_context_service import SchemaContextService

def build_sql_prompt(question: str, history = None, company_id = None):

    history_text = ""

    if history:

        history_text = "\nConversation History:\n"

        for item in history[-2:]:

            history_text += (
                f"\nUser: {item['question']}"
                f"\nPrevious SQL: {item['sql_query']}"
            )

    if company_id:
        schema_text = SchemaContextService.get_relevant_schema(company_id, question)
    else:
        schema_text = get_database_schema(company_id)

    prompt = f"""
You are an expert Microsoft SQL Server SQL generator.

Database Schema:
{schema_text}

Business Context:
Sales = revenue
Cost = product cost
Quantity = units sold
UnitPrice = selling price
OrderDate = sales date
Reseller = Seller/Customer
Employee = Salesperson
Region = Sales Territory

Products.Product = product name
Region.Region = sales region
Salesperson.Salesperson = employee name
Reseller.Reseller = reseller name
Targets.Target = sales target
Targets.TargetMonth = target month

Relationships:
Sales.ProductKey = Products.ProductKey
Sales.ResellerKey = Reseller.ResellerKey
Sales.EmployeeKey = Salesperson.EmployeeKey
Sales.SalesTerritoryKey = Region.SalesTerritoryKey
Salesperson.EmployeeKey = SalespersonRegion.EmployeeKey
Region.SalesTerritoryKey = SalespersonRegion.SalesTerritoryKey

Rules:
- Schema above is the only source of truth.
- Use only tables and columns in schema.
- Never invent tables or columns.
- Generate Microsoft SQL Server SQL only.
- SELECT queries only.
- Use JOINs only when required.
- Return exactly one executable SQL statement.

SQL Server Rules:
- Never use ROW_NUMBER() inside GROUP BY.
- Never add integers directly to DATE values.
- Use DATEADD() for all date arithmetic.
- Window functions are allowed only in SELECT or ORDER BY.

OUTPUT RULES:
- Return SQL only.
- Never include : <think> or </think>
- No explanation.
- No markdown.
- No code fences.
- First character must be S in SELECT.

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
{rows[:10]}

Generate:

Key Findings:
NON_ANALYTICS_QUERY
- Maximum 3 bullet points

Business Insight:

- Maximum 2 sentences

Recommendation:

- Maximum 1 sentence

Suggested Questions:

- Generate exactly 3 relevant follow-up business questions

Rules:
- Plain text only
- No markdown
- No **, #, or numbering
- No SQL terms
- Maximum 120 words total
- Focus on business value and actionable insights
"""

    return prompt