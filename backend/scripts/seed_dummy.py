"""대시보드 시연용 더미 데이터를 생성한다.

실행: backend 폴더에서 `py scripts/seed_dummy.py` → data/app.db
"""
import random
import sys
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db import get_conn, init_db  # noqa: E402

CLASS_IDS = tuple(str(n) for n in range(1, 6))
STUDENT_COUNT = 30
SESSIONS_PER_STUDENT = 8
STEPS = ("괄호 풀기", "이항", "동류항 정리", "계수로 나누기", "검산")
PROBLEM_IDS = ("eq01", "eq02", "eq03", "eq05")
CLASS_MISCONCEPTIONS = {
    "1": "BOTH_SIDES",
    "2": "LIKE_TERMS",
    "3": "SIGN_TRANSPOSE",
    "4": "MINUS_PAREN",
    "5": "DISTRIBUTE_PARTIAL",
}


def _session_time(start: datetime, now: datetime, week: int) -> str:
    day = 7 * week + random.randrange(7)
    candidate = start + timedelta(days=day, hours=random.randrange(8, 17), minutes=random.randrange(60))
    return min(candidate, now).strftime("%Y-%m-%d %H:%M:%S")


def _hint_level(week: int, student_number: int) -> int:
    if week == 0:
        return 3
    if week == 1:
        return 3 if student_number <= 20 else 2
    if week == 2:
        return 3 if student_number <= 9 else 2
    return 2


FOCUS_STEP = {"3": "이항", "5": "괄호 풀기"}


def _is_stuck(class_id: str, idx: int) -> bool:
    """시연 핵심 단계 막힘 패턴.
    3반 이항 = 60% (전체에서 가장 높게), 5반 괄호 풀기 = 6/13 ≈ 46% (3반보다 확실히 낮게).
    5반 주기(13)에서 막히지 않는 구간은 최대 7칸이라, 학생 8세션 안에 최소 1번은 막힌다
    → DISTRIBUTE_PARTIAL 학생 10명 유지."""
    if class_id == "3":
        return idx % 5 < 3
    return idx % 13 < 6


def _event_for_session(
    class_id: str,
    student_number: int,
    session_number: int,
    class_session_number: int,
) -> tuple[str | None, str | None]:
    if class_id in FOCUS_STEP:
        is_stuck = _is_stuck(class_id, class_session_number)
        step = FOCUS_STEP[class_id]
        previous_stuck = sum(
            (student_number - 1) * SESSIONS_PER_STUDENT + n < class_session_number
            and _is_stuck(class_id, (student_number - 1) * SESSIONS_PER_STUDENT + n)
            for n in range(SESSIONS_PER_STUDENT)
        )
        misconception = (
            CLASS_MISCONCEPTIONS[class_id]
            if is_stuck
            and student_number <= (12 if class_id == "3" else 10)
            and previous_stuck < 2
            else None
        )
        return (step, misconception) if is_stuck else (None, None)

    if session_number % 4:
        return None, None
    misconception = CLASS_MISCONCEPTIONS[class_id] if student_number <= 6 else None
    return STEPS[(student_number + int(class_id)) % len(STEPS)], misconception


def main() -> None:
    init_db()
    random.seed(42)
    now = datetime.combine(datetime.now().date(), datetime.min.time())
    start = now - timedelta(days=27)
    sessions = []
    events = []

    # 히트맵이 자연스럽게 보이도록: 반·단계마다 8~22%의 배경 막힘 (오개념 없이 기록 → 오개념 집계는 그대로)
    # 시연 핵심 칸(3반 이항, 5반 괄호 풀기)에는 넣지 않는다. 별도 RNG라 기존 시간·점수 값과 독립.
    noise_rng = random.Random(7)
    noise_rate = {
        (cid, step): noise_rng.uniform(0.08, 0.22)
        for cid in CLASS_IDS
        for step in STEPS
        if FOCUS_STEP.get(cid) != step
    }
    # 관심 필요 학생: 반마다 3~5명, 번호를 섞어서
    alert_rng = random.Random(11)
    alert_numbers = {cid: set(alert_rng.sample(range(1, STUDENT_COUNT + 1), alert_rng.randint(3, 5))) for cid in CLASS_IDS}

    for class_id in CLASS_IDS:
        class_session_number = 0
        for student_number in range(1, STUDENT_COUNT + 1):
            student_id = f"1-{class_id}-{student_number:02d}"
            for session_number in range(SESSIONS_PER_STUDENT):
                week = session_number // 2
                session_id = f"dummy-{class_id}-{student_number:02d}-{session_number + 1:02d}"
                problem_id = "eq05" if class_id == "5" else PROBLEM_IDS[(student_number + session_number) % len(PROBLEM_IDS)]
                hint_level = _hint_level(week, student_number)
                solved = int(session_number != SESSIONS_PER_STUDENT - 1)
                is_alert_student = student_number in alert_numbers[class_id]
                # 관심 필요 학생은 설명 점수 20~45 → 학습률 50% 미만, 나머지는 70~95
                explain_score = (
                    random.randint(20, 45) if is_alert_student else random.randint(70, 95)
                ) if solved else None
                step, misconception = _event_for_session(
                    class_id, student_number, session_number, class_session_number
                )

                sessions.append(
                    (
                        session_id,
                        student_id,
                        class_id,
                        problem_id,
                        "done" if solved else "hint",
                        hint_level,
                        step,
                        solved,
                        explain_score,
                        _session_time(start, now, week),
                    )
                )
                if step:
                    events.append(
                        (
                            session_id,
                            student_id,
                            class_id,
                            step,
                            misconception,
                            sessions[-1][-1],
                        )
                    )
                for noise_step in STEPS:
                    rate = noise_rate.get((class_id, noise_step))
                    if rate and noise_step != step and noise_rng.random() < rate:
                        events.append((session_id, student_id, class_id, noise_step, None, sessions[-1][-1]))
                class_session_number += 1

    with get_conn() as conn:
        conn.execute("DELETE FROM messages WHERE session_id LIKE 'dummy-%'")
        conn.execute("DELETE FROM events WHERE session_id LIKE 'dummy-%'")
        conn.execute("DELETE FROM sessions WHERE session_id LIKE 'dummy-%'")
        conn.executemany(
            """INSERT INTO sessions
               (session_id, student_id, class_id, problem_id, stage, hint_level, step,
                solved, explain_score, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            sessions,
        )
        conn.executemany(
            """INSERT INTO events
               (session_id, student_id, class_id, step, misconception, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            events,
        )

    print(f"더미 데이터 생성 완료: 학생 150명, 세션 {len(sessions)}개, 막힘 이벤트 {len(events)}개")


if __name__ == "__main__":
    main()
