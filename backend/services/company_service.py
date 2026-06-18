from sqlalchemy import text

from database import engine


class CompanyService:

    @staticmethod
    def company_exists(
        company_id: str
    ):

        query = """
        SELECT 1
        FROM companies
        WHERE company_id = :company_id
        """

        with engine.connect() as connection:

            result = connection.execute(
                text(query),
                {
                    "company_id":
                        company_id
                }
            )

            return (
                result.fetchone()
                is not None
            )