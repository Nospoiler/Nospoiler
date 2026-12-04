"""POST /chat, /hint, /explain. 담당: 백엔드 A"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import llm, prompts
from ..services import session as S
from .problems import get_problem

router = APIRouter()

VALID_STAGES = {"diagnose", "hint", "explain", "done"}

FALLBACK_REPLY = "좋아요. 지금 어느 단계까지 해봤는지 식으로 한 번 써 줄래요?"
SAFE_REPLY = "정답은 직접 찾아야 실력이 돼요! 지금 식에서 다음에 할 일은 무엇일까요?"
CORRECT_REPLY = "맞아요! 스스로 정답을 찾아냈네요 👏 이제 왜 그렇게 풀었는지 내 말로 설명해 볼까요?"


class ChatBody(BaseModel):
    session_id: str
    student_id: str
    problem_id: str
    message: str


class HintBody(BaseModel):
    session_id: str


class ExplainBody(BaseModel):
    session_id: str
    explanation: str


def _clean(raw: dict, s: dict, problem: dict) -> dict:
    """LLM 출력을 계약 형식으로 정리 (허용 목록 밖 값은 버린다)"""
    stage = raw.get("stage") if raw.get("stage") in VALID_STAGES else s["stage"]
    step = raw.get("step") if raw.get("step") in prompts.STEPS else None
    mis = raw.get("misconception") if raw.get("misconception") in prompts.MISCONCEPTIONS else None
    solved = bool(raw.get("solved")) or stage == "explain"
    reply = str(raw.get("reply") or FALLBACK_REPLY)
    if not solved and S.leaks_answer(reply, problem["answer"]):
        reply = SAFE_REPLY
    if solved:
        stage = "explain"
    return {"reply": reply, "stage": stage, "step": step, "misconception": mis, "solved": solved}


def _respond(s: dict, out: dict, hint_level: int) -> dict:
    S.update(
        s["session_id"],
        stage=out["stage"],
        hint_level=hint_level,
        step=out["step"] or s["step"],
        solved=int(out["solved"]),
    )
    S.add_message(s["session_id"], "ai", out["reply"])
    return {**out, "hint_level": hint_level, "independence": S.independence(hint_level)}


@router.post("/chat")
def chat(body: ChatBody):
    problem = get_problem(body.problem_id)
    if not problem:
        raise HTTPException(404, "문제를 찾을 수 없어요.")
    s = S.get_or_create(body.session_id, body.student_id, body.problem_id)
    hist = S.history(s["session_id"])
    S.add_message(s["session_id"], "student", body.message)

    raw = llm.call_json(
        prompts.TUTOR_SYSTEM,
        prompts.tutor_user(problem, s["stage"], s["hint_level"], hist, body.message),
        fallback={"reply": FALLBACK_REPLY, "stage": s["stage"], "step": s["step"], "misconception": None, "solved": False},
    )
    out = _clean(raw, s, problem)

    # 정답 서버 판정: 학생 메시지에 정답이 있으면 AI 판단과 상관없이 정답 처리
    # (AI가 정답을 확인하며 "x = 4"를 말해도 유출 방지에 걸려 엉뚱한 답이 나가던 문제 방지)
    if S.contains_answer(body.message, problem["answer"]) and s["stage"] in ("diagnose", "hint"):
        if not bool(raw.get("solved")):
            out["reply"] = CORRECT_REPLY
        out.update(stage="explain", solved=True, misconception=None)

    hint_level = s["hint_level"]
    if out["misconception"]:
        # 틀린 시도 → 오개념 기록 + 힌트 한 단계 열림
        hint_level = min(hint_level + 1, 3)
        S.add_event(s, out["step"] or s["step"], out["misconception"])
        if out["stage"] == "diagnose":
            out["stage"] = "hint"
    elif s["stage"] == "diagnose" and hist:
        out["stage"] = "hint" if not out["solved"] else out["stage"]
    return _respond(s, out, hint_level)


@router.post("/hint")
def hint(body: HintBody):
    s = S.get(body.session_id)
    if not s:
        # 첫 메시지 전에 힌트 버튼을 누른 경우: 프론트가 만드는 세션 ID 형식
        # "{학생ID 1-3-07}-{문제ID}-{시각}"에서 학생·문제를 꺼내 세션을 만든다 (API 형식은 그대로)
        parts = body.session_id.split("-")
        if len(parts) >= 5 and get_problem(parts[3]):
            s = S.get_or_create(body.session_id, "-".join(parts[:3]), parts[3])
        else:
            raise HTTPException(404, "먼저 문제를 골라 대화를 시작해 주세요.")
    problem = get_problem(s["problem_id"])
    hint_level = min(s["hint_level"] + 1, 3)

    raw = llm.call_json(
        prompts.TUTOR_SYSTEM,
        prompts.tutor_user(problem, "hint", hint_level, S.history(s["session_id"]), "(힌트 버튼)", mode="hint"),
        fallback={"reply": "지금 단계에서 무엇을 먼저 해야 할지 풀이 순서를 떠올려 볼까요?", "stage": "hint", "step": s["step"], "misconception": None, "solved": False},
    )
    out = _clean(raw, {**s, "stage": "hint"}, problem)
    out["stage"], out["solved"] = "hint", False
    S.add_event(s, out["step"] or s["step"] or problem["solution_steps"][0]["step"], None)
    return _respond(s, out, hint_level)


@router.post("/explain")
def explain(body: ExplainBody):
    s = S.get(body.session_id)
    if not s:
        raise HTTPException(404, "세션을 찾을 수 없어요.")
    problem = get_problem(s["problem_id"])

    raw = llm.call_json(
        prompts.EXPLAIN_SYSTEM,
        prompts.explain_user(problem, body.explanation),
        fallback={"score": 60, "feedback": "끝까지 설명해 줘서 좋아요. 각 단계를 왜 했는지 이유도 함께 말해 보세요.", "misconception": None},
    )
    try:
        score = max(0, min(100, int(raw.get("score", 60))))
    except (TypeError, ValueError):
        score = 60
    mis = raw.get("misconception") if raw.get("misconception") in prompts.MISCONCEPTIONS else None
    if mis:
        S.add_event(s, None, mis)
    S.update(s["session_id"], explain_score=score, stage="done")
    return {"score": score, "feedback": str(raw.get("feedback") or ""), "misconception": mis}
