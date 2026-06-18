class TenantService:

    @staticmethod
    def get_tenant_context(user: dict):

        return {
            "company_id":
                user["company_id"],

            "company_name":
                user["company_name"],

            "company_code":
                user["company_code"],

            "employee_id":
                user["employee_id"],

            "role":
                user["role"]
        }