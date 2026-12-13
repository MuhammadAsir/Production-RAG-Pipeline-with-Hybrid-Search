from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.models.health import HealthStatus
from app.services.health import get_health

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthStatus)
def health(settings: Annotated[Settings, Depends(get_settings)]) -> HealthStatus:
    return get_health(settings)
