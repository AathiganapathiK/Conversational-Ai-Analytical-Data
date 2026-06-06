from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

def classify_intent(
    question: str
):

    prompt = f"""
Classify the user request.

Return ONLY:

ANALYTICS

or

GENERAL

ANALYTICS:
- Sales analysis
- Revenue analysis
- Customer analysis
- Product analysis
- Reports
- Metrics
- Trends
- Business data queries

GENERAL:
- Greetings
- Casual conversation
- Help requests
- Questions about system capabilities
- Questions about what can be asked

Question:
{question}
"""

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        temperature=0,
        max_tokens=3,
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    return (
        response
        .choices[0]
        .message
        .content
        .strip()
        .upper()
    )



# ANALYTICS_KEYWORDS = [

#     # Metrics
#     "sales",
#     "revenue",
#     "profit",
#     "cost",
#     "quantity",

#     # Business entities
#     "customer",
#     "customers",
#     "product",
#     "products",
#     "region",
#     "department",
#     "business unit",

#     # Analytics operations
#     "top",
#     "bottom",
#     "highest",
#     "lowest",
#     "average",
#     "sum",
#     "count",
#     "total",
#     "trend",
#     "growth",
#     "compare",
#     "analysis",
#     "report",
#     "show",
#     "list",
#     "find"
# ]


# def is_analytics_query(
#     question: str
# ):

#     question = (
#         question
#         .lower()
#         .strip()
#     )

#     for keyword in ANALYTICS_KEYWORDS:

#         if keyword in question:

#             return True

#     return False