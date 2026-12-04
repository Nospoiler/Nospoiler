"""더미 데이터 생성 (CLAUDE.md 9장). 담당: 백엔드 B
실행: backend 폴더에서 `py scripts/seed_dummy.py` → data/app.db

뼈대 상태: 테이블만 만들고 기존 더미를 지운다. 아래 TODO를 채운다.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db import get_conn, init_db  # noqa: E402

random.seed(42)


def main() -> None:
    init_db()
    with get_conn() as conn:
        # 더미 세션은 session_id를 'dummy-'로 시작하게 해서 실제 기록과 구분
        conn.execute("DELETE FROM events WHERE session_id LIKE 'dummy-%'")
        conn.execute("DELETE FROM sessions WHERE session_id LIKE 'dummy-%'")

        # TODO(백엔드 B):
        #  - 1~5반 x 30명, 학생 ID 1-{반}-{번호:02d}
        #  - 학생당 sessions 5~10개, created_at을 최근 4주에 분포 (hint_level, solved, explain_score 포함)
        #  - events: 막힌 step / misconception
        #  - 3반: SIGN_TRANSPOSE 몰림, 이항 막힘률 ~60%
        #  - 5반: DISTRIBUTE_PARTIAL 많음, 괄호 풀기 막힘 높음
        #  - 4주간 자립도 40 → 60 상승, 반마다 alert 학생 3~5명
    print("더미 데이터 생성 완료 (뼈대: 아직 비어 있음)")


if __name__ == "__main__":
    main()
