"""대시보드 집계와 추천 문구 생성. 담당: 백엔드 B

뼈대 상태: 4장 형식의 빈 응답을 돌려준다. 아래 TODO를 채운다.
데이터는 sessions(풀이 기록) + events(막힘/오개념) 테이블. 더미와 실제 기록이 같은 테이블에 섞여 있다.
학습률/자립도 계산은 services/session.py의 independence(), learning_rate() 사용.
"""
from .. import llm, prompts
from ..services.session import UNDERSTOOD_THRESHOLD, independence, learning_rate  # noqa: F401


def recommendation(class_id: str, top_label: str | None, count: int, stats: dict) -> str:
    """8-3. LLM으로 만들고, 실패하면 규칙 기반 문장"""
    if not top_label:
        return "아직 데이터가 충분하지 않아요."
    name = "전체" if class_id == "all" else f"{class_id}반"
    rule = f"{name}: 다음 수업에서 '{top_label}'를 다시 설명하세요 ({count}명)."
    raw = llm.call_json(prompts.RECOMMEND_SYSTEM, str(stats), fallback={"recommendation": rule})
    return str(raw.get("recommendation") or rule)


def build_dashboard(class_id: str) -> dict:
    # TODO(백엔드 B): sessions/events에서 집계
    #  - heatmap: 반(또는 학생) × 단계별 stuck_rate
    #  - misconceptions: 코드별 count (학생 수 기준), 상위 5개
    #  - students: learning_rate, understood(>= UNDERSTOOD_THRESHOLD), alert(학습률<50 or 같은 오개념 3회+)
    #  - trend: 최근 4주 주별 평균 자립도, week_change = 이번 주 - 지난주
    return {
        "class_id": class_id,
        "avg_learning_rate": 0,
        "understood_count": 0,
        "not_understood_count": 0,
        "avg_independence": 0,
        "week_change": 0,
        "avg_explain_score": 0,
        "heatmap": [],
        "misconceptions": [],
        "recommendation": "아직 데이터가 충분하지 않아요.",
        "students": [],
        "trend": [],
    }
