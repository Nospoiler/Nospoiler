"""GET /dashboard. 담당: 백엔드 B"""
from fastapi import APIRouter

from ..services.aggregate import build_dashboard

router = APIRouter()


@router.get("/dashboard")
def dashboard(class_id: str = "all"):
    return build_dashboard(class_id)
