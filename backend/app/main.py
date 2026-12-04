"""FastAPI 앱. 실행: uvicorn app.main:app --reload --port 8000 (backend 폴더에서)"""
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .db import init_db
from .routers import chat, dashboard, problems

app = FastAPI(title="Nospoiler API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(problems.router)
app.include_router(chat.router)
app.include_router(dashboard.router)


@app.on_event("startup")
def _startup() -> None:
    init_db()


@app.get("/health")
def health():
    return {"ok": True}


# ── 배포용: 빌드된 프론트(frontend/dist)가 있으면 같은 주소에서 화면도 서빙 ──
# 로컬 개발(npm run dev) 때는 dist가 없어도 그대로 동작한다.
FRONT_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

if FRONT_DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=FRONT_DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        # /student, /teacher 같은 화면 경로는 전부 index.html (React Router가 처리)
        file = (FRONT_DIST / path).resolve()
        # dist 바깥 파일(예: ../../backend/.env)은 절대 내보내지 않는다
        if path and file.is_file() and file.is_relative_to(FRONT_DIST.resolve()):
            return FileResponse(file)
        return FileResponse(FRONT_DIST / "index.html")
