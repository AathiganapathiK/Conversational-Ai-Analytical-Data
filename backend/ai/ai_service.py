from ai.providers.provider_factory import (
    ProviderFactory
)

from services.model_routing_service import (
    ModelRoutingService
)

from ai.prompt_builder import (
    build_sql_prompt,
    build_summary_prompt
)

from services.llm_execution_service import (
    LLMExecutionService
)

def get_llm_provider(
    purpose: str
):

    provider_config = (
        ModelRoutingService
        .get_model_for_purpose(
            purpose
        )
    )

    provider = (
        ProviderFactory
        .get_provider(
            provider_config[
                "provider_type"
            ]
        )
    )

    return (
        provider,
        provider_config[
            "model_name"
        ]
    )



def generate_sql_query(question: str, history = None, company_id = None):

    prompt = build_sql_prompt(question, history, company_id)

    response = (
        LLMExecutionService.execute(
            purpose=
                "sql_generation",

            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            company_id=company_id
        )
    )

    sql_query = response.choices[0].message.content

    # Remove markdown formatting
    sql_query = sql_query.replace("```sql", "")
    sql_query = sql_query.replace("```", "")
    sql_query = sql_query.strip()
    print(sql_query)

    return {
        "sql_query": sql_query,
        "usage": response.usage
    }


def generate_business_summary(
    question: str,
    sql_query: str,
    rows,
    company_id = None
):

    prompt = build_summary_prompt(
        question,
        sql_query,
        rows
    )


    response = (
        LLMExecutionService.execute(
            purpose="insight",

            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            company_id=company_id
        )
    )

    return {
        "summary":
            response.choices[0].message.content,

        "usage":
            response.usage
    }