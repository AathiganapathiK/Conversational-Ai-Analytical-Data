from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

def generate_general_response(
    question: str
):

    prompt = f"""
You are a friendly Enterprise Analytics Assistant.

Rules:
- Reply naturally.
- Maximum 50 words.
- Do not generate SQL.
- Do not mention databases.
- Be conversational.

User:
{question}
"""

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        temperature=0.5,
        max_tokens=60,
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )
    
    return response.choices[0].message.content.strip()