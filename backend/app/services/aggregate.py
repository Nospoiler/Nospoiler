"""더미 및 실제 학습 기록의 대시보드 집계와 추천 문구 생성."""
from collections import Counter, defaultdict
from collections.abc import Iterable
from datetime import date, timedelta
from functools import lru_cache
from statistics import mean

from .. import llm, prompts
from ..db import get_conn
from .session import UNDERSTOOD_THRESHOLD, independence, learning_rate

CLASS_IDS = ("1", "2", "3", "4", "5")
EMPTY_RECOMMENDATION = "아직 데이터가 충분하지 않아요."
MISCONCEPTION_LABELS = {
    code: description.split(" (예:", 1)[0]
    for code, description in prompts.MISCONCEPTIONS.items()
}


@lru_cache(maxsize=32)
def recommendation(class_id: str, code: str, count: int) -> str:
    """반, 최다 오개념, 해당 학생 수가 같으면 추천 문구를 재사용한다."""
    name = "전체" if class_id == "all" else f"{class_id}반"
    label = MISCONCEPTION_LABELS[code]
    topic = "이항할 때 부호 변화" if code == "SIGN_TRANSPOSE" else label
    prefix = f"{name}: 다음 수업에서 '"
    suffix = f"'를 다시 설명하세요 ({count}명)."
    rule = f"{prefix}{topic}{suffix}"
    raw = llm.call_json(
        prompts.RECOMMEND_SYSTEM,
        f"범위: {name}\n최다 오개념: {label}\n학생 수: {count}명\n추천 문장 형식: {rule}",
        fallback={"recommendation": rule},
    )
    message = raw.get("recommendation")
    if isinstance(message, str):
        message = message.strip()
        if (
            message.startswith(prefix)
            and message.endswith(suffix)
            and message[len(prefix):-len(suffix)].strip()
        ):
            return message
    return rule


def _average(values: Iterable[int | float]) -> float:
    values = list(values)
    return mean(values) if values else 0


def build_dashboard(class_id: str) -> dict:
    all_classes = class_id == "all"
    with get_conn() as conn:
        conn.execute("BEGIN")
        sessions = conn.execute(
            """SELECT session_id, student_id, class_id, hint_level, explain_score,
                      date(created_at) AS session_date
               FROM sessions WHERE ? OR class_id = ?""",
            (all_classes, class_id),
        ).fetchall()
        events = conn.execute(
            """SELECT s.session_id, s.student_id, s.class_id, e.step, e.misconception
               FROM sessions AS s JOIN events AS e ON s.session_id = e.session_id
               WHERE ? OR s.class_id = ?""",
            (all_classes, class_id),
        ).fetchall()

    today = date.today()
    first_day = today - timedelta(days=27)
    weekly_independence = [[] for _ in range(4)]
    student_sessions = defaultdict(list)
    session_counts = Counter()
    for session in sessions:
        student_sessions[session["student_id"]].append(session)
        row_id = session["class_id"] if all_classes else session["student_id"]
        session_counts[row_id] += 1
        if session["session_date"]:
            session_day = date.fromisoformat(session["session_date"])
            if first_day <= session_day <= today:
                week_index = (session_day - first_day).days // 7
                weekly_independence[week_index].append(independence(session["hint_level"]))

    stuck_sessions = defaultdict(set)
    student_misconceptions = defaultdict(Counter)
    misconception_students = defaultdict(set)
    for event in events:
        row_id = event["class_id"] if all_classes else event["student_id"]
        if event["step"] in prompts.STEPS:
            stuck_sessions[row_id, event["step"]].add(event["session_id"])
        code = event["misconception"]
        if code in MISCONCEPTION_LABELS:
            student_id = event["student_id"]
            student_misconceptions[student_id][code] += 1
            misconception_students[code].add(student_id)

    row_ids = sorted(set(CLASS_IDS) | session_counts.keys()) if all_classes else sorted(session_counts)
    heatmap = [
        {
            "class_id": row_id if all_classes else class_id,
            "student_id": None if all_classes else row_id,
            "step": step,
            "stuck_rate": len(stuck_sessions[row_id, step]) / session_counts[row_id]
            if session_counts[row_id]
            else 0,
        }
        for row_id in row_ids
        for step in prompts.STEPS
    ]
    top_codes = sorted(
        misconception_students, key=lambda code: (-len(misconception_students[code]), code)
    )[:5]
    misconceptions = [
        {"code": code, "label": MISCONCEPTION_LABELS[code], "count": len(misconception_students[code])}
        for code in top_codes
    ]

    students = []
    student_learning_rates = []
    for student_id, records in sorted(student_sessions.items()):
        rate = mean(learning_rate(row["hint_level"], row["explain_score"]) for row in records)
        student_learning_rates.append(rate)
        counts = student_misconceptions[student_id]
        top_code = min(counts, key=lambda code: (-counts[code], code), default=None)
        submitted_scores = (row["explain_score"] for row in records if row["explain_score"] is not None)
        students.append(
            {
                "id": student_id,
                "learning_rate": round(rate, 2),
                "understood": rate >= UNDERSTOOD_THRESHOLD,
                "independence": round(mean(independence(row["hint_level"]) for row in records), 2),
                "avg_score": round(_average(submitted_scores), 2),
                "top_misconception": top_code,
                "alert": rate < 50 or counts.get(top_code, 0) >= 3,
            }
        )

    understood_count = sum(student["understood"] for student in students)
    weekly_averages = [_average(values) for values in weekly_independence]
    submitted_scores = (row["explain_score"] for row in sessions if row["explain_score"] is not None)
    trend = []
    for index, average in enumerate(weekly_averages):
        week_end = first_day + timedelta(days=7 * index + 6)
        week_of_month = (week_end.day - 1) // 7 + 1
        trend.append({
            "week": f"{week_end.month}월 {week_of_month}주",
            "avg_independence": round(average, 2),
        })

    return {
        "class_id": class_id,
        "avg_learning_rate": round(_average(student_learning_rates), 2),
        "understood_count": understood_count,
        "not_understood_count": len(students) - understood_count,
        "avg_independence": round(_average(independence(row["hint_level"]) for row in sessions), 2),
        "week_change": round(weekly_averages[-1] - weekly_averages[-2], 2),
        "avg_explain_score": round(_average(submitted_scores), 2),
        "heatmap": heatmap,
        "misconceptions": misconceptions,
        "recommendation": recommendation(class_id, top_codes[0], misconceptions[0]["count"])
        if misconceptions
        else EMPTY_RECOMMENDATION,
        "students": students,
        "trend": trend,
    }
