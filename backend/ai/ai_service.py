# generate_sql_query	AI SQL generation
# generate_business_summary	AI business insight generation
from groq import Groq
import os
from dotenv import load_dotenv

from ai.prompt_builder import (
    build_sql_prompt,
    build_summary_prompt
)

load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)


def generate_sql_query(question: str,history = None):

    prompt = build_sql_prompt(question,history)

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    sql_query = response.choices[0].message.content

    # Remove markdown formatting
    sql_query = sql_query.replace("```sql", "")
    sql_query = sql_query.replace("```", "")
    sql_query = sql_query.strip()

    return {
        "sql_query": sql_query,
        "usage": response.usage
    }


def generate_business_summary(
    question: str,
    sql_query: str,
    rows
):

    prompt = build_summary_prompt(
        question,
        sql_query,
        rows
    )

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    return {
        "summary":
            response.choices[0].message.content,

        "usage":
            response.usage
    }