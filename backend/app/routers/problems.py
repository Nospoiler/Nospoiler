"""문제 은행 / 출제 API. 담당: 백엔드 A"""
import json
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..db import get_conn
from ..prompts import STEPS

router = APIRouter()

BANK_PATH = Path(__file__).resolve().parents[2] / "data" / "problems.json"
PUBLIC_FIELDS = ("id", "title", "question", "difficulty")


def load_all_problems() -> list[dict]:
    """문제 은행(problems.json) + 교사가 추가한 문제"""
    bank = json.loads(BANK_PATH.read_text(encoding="utf-8"))
    with get_conn() as conn:
        custom = [json.loads(r["data"]) for r in conn.execute("SELECT data FROM custom_problems ORDER BY id")]
    return bank + custom


def get_problem(problem_id: str) -> dict | None:
    return next((p for p in load_all_problems() if p["id"] == problem_id), None)


def public(p: dict) -> dict:
    # 정답·풀이는 학생 화면에 절대 내려보내지 않는다
    return {k: p[k] for k in PUBLIC_FIELDS}


@router.get("/problems")
def list_problems(class_id: str | None = None):
    problems = load_all_problems()
    if class_id:
        with get_conn() as conn:
            ids = {r["problem_id"] for r in conn.execute("SELECT problem_id FROM assignments WHERE class_id = ?", (class_id,))}
        assigned = [p for p in problems if p["id"] in ids]
        if assigned:  # 출제된 문제가 없으면 전체를 보여준다 (빈 화면 방지)
            problems = assigned
    return [public(p) for p in problems]


@router.get("/problems/bank")
def list_bank():
    return load_all_problems()


class SolutionStep(BaseModel):
    step: str
    work: str


class NewProblem(BaseModel):
    title: str = "교사 출제 문제"
    question: str
    answer: str
    difficulty: int = 1
    solution_steps: list[SolutionStep]
    common_misconceptions: list[str] = []


@router.post("/problems")
def add_problem(body: NewProblem):
    steps = [s for s in body.solution_steps if s.work.strip()]
    if not body.question.strip() or not body.answer.strip() or not steps:
        raise HTTPException(400, "문제, 정답, 풀이 단계를 모두 입력해 주세요.")
    if any(s.step not in STEPS for s in steps):
        raise HTTPException(400, f"풀이 단계 이름은 {STEPS} 중 하나여야 해요.")

    with get_conn() as conn:
        n = conn.execute("SELECT COUNT(*) FROM custom_problems").fetchone()[0]
        new_id = f"t{n + 1:02d}"
        data = body.model_dump()
        data["solution_steps"] = [s.model_dump() for s in steps]
        data["id"] = new_id
        conn.execute("INSERT INTO custom_problems (id, data) VALUES (?, ?)", (new_id, json.dumps(data, ensure_ascii=False)))
    return {"id": new_id}


class AssignBody(BaseModel):
    class_id: str
    problem_ids: list[str]


@router.post("/assign")
def assign(body: AssignBody):
    with get_conn() as conn:
        conn.execute("DELETE FROM assignments WHERE class_id = ?", (body.class_id,))
        conn.executemany(
            "INSERT INTO assignments (class_id, problem_id) VALUES (?, ?)",
            [(body.class_id, pid) for pid in body.problem_ids],
        )
    return {"ok": True}
