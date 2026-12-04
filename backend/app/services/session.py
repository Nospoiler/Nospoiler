"""세션 상태(힌트 단계 등) 관리와 자립도/학습률 계산. 담당: 백엔드 A"""
import re

from ..db import get_conn

INDEPENDENCE = {0: 100, 1: 80, 2: 60, 3: 40}
UNDERSTOOD_THRESHOLD = 60


def independence(hint_level: int) -> int:
    return INDEPENDENCE[max(0, min(hint_level, 3))]


def learning_rate(hint_level: int, explain_score: int | None) -> int:
    """문제별 학습률 = 자립도 50% + 설명 점수 50% (설명 미제출은 0점)"""
    return round(independence(hint_level) * 0.5 + (explain_score or 0) * 0.5)


def get_or_create(session_id: str, student_id: str, problem_id: str) -> dict:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,)).fetchone()
        if row:
            return dict(row)
        class_id = student_id.split("-")[1] if student_id.count("-") >= 2 else "0"
        conn.execute(
            "INSERT INTO sessions (session_id, student_id, class_id, problem_id) VALUES (?, ?, ?, ?)",
            (session_id, student_id, class_id, problem_id),
        )
        return dict(conn.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,)).fetchone())


def get(session_id: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,)).fetchone()
        return dict(row) if row else None


def update(session_id: str, **fields) -> None:
    if not fields:
        return
    cols = ", ".join(f"{k} = ?" for k in fields)
    with get_conn() as conn:
        conn.execute(f"UPDATE sessions SET {cols} WHERE session_id = ?", (*fields.values(), session_id))


def history(session_id: str) -> list[dict]:
    with get_conn() as conn:
        return [dict(r) for r in conn.execute("SELECT role, content FROM messages WHERE session_id = ? ORDER BY id", (session_id,))]


def add_message(session_id: str, role: str, content: str) -> None:
    with get_conn() as conn:
        conn.execute("INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)", (session_id, role, content))


def add_event(s: dict, step: str | None, misconception: str | None) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO events (session_id, student_id, class_id, step, misconception) VALUES (?, ?, ?, ?, ?)",
            (s["session_id"], s["student_id"], s["class_id"], step, misconception),
        )


def _norm(s: str) -> str:
    return re.sub(r"\s+", "", s).lower()


def says_answer(message: str, answer: str) -> bool:
    """학생 메시지에 정답이 있는지 서버가 직접 판정 (AI가 정답을 놓쳐도 시연이 멈추지 않게).
    인정: "x=4", "x = 4", "x는 4", "4", "4입니다", "...그래서 x = 4" / 불인정: "2x=4", "x=40", "x=4.5"
    """
    value = _norm(answer).split("=")[-1]
    if not value:
        return False
    m = _norm(message)
    v = re.escape(value)
    # 식 속의 x = 값 (앞이 숫자·문자·소수점이면 2x=4 같은 중간 식이므로 제외, 뒤에 숫자·소수점·분수가 이어져도 제외)
    if re.search(rf"(?<![0-9a-z.])x(=|는|은){v}(?![0-9./])", m):
        return True
    # 값만 단독으로 답한 경우 ("4", "4요", "4입니다", "답은 4")
    return re.fullmatch(rf"(답은|정답은)?{v}(이에요|예요|입니다|이요|요)?[.!~]*", m) is not None


def leaks_answer(reply: str, answer: str) -> bool:
    """AI 답변에 정답(x = 4 등)이 그대로 들어있는지 검사 — 정답 유출 안전장치"""
    a = _norm(answer)
    value = a.split("=")[-1]
    r = _norm(reply)
    return a in r or f"x={value}" in r or f"x는{value}" in r
