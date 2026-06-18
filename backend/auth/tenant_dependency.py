from fastapi import Depends

from auth.dependencies import (
    get_current_user
)

from services.tenant_service import (
    TenantService
)


def get_tenant_context(
    user=Depends(
        get_current_user
    )
):

    return TenantService.get_tenant_context(
        user
    )
