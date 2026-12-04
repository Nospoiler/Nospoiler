"""문제 은행 자동 검산. 실행: backend 폴더에서 `py scripts/check_problems.py`

검사 항목
- 문제 식과 풀이 단계의 모든 식이 정답 x 값에서 성립하는지 (그리고 x+1에서는 성립하지 않는지 = 해가 같은지)
- 단계 이름이 고정 목록(괄호 풀기/이항/동류항 정리/계수로 나누기/검산)에 있고 순서가 맞는지
- 오개념 코드, 난이도, id 중복
자동 검산을 통과해도 사람이 한 번 더 눈으로 확인한다.
"""
import json
import re
import sys
from fractions import Fraction
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

STEPS = ["괄호 풀기", "이항", "동류항 정리", "계수로 나누기", "검산"]
CODES = {"SIGN_TRANSPOSE", "DISTRIBUTE_PARTIAL", "BOTH_SIDES", "NEGATIVE_DIVIDE", "MINUS_PAREN", "LIKE_TERMS"}
PATH = Path(__file__).resolve().parent.parent / "data" / "problems.json"


def to_py(expr: str) -> str:
    expr = re.sub(r"\(.*?곱함\)", "", expr)  # "(양변에 2를 곱함)" 같은 설명 제거
    expr = re.sub(r"(\d)\s*([x(])", r"\1*\2", expr)  # 2x → 2*x, 2( → 2*(
    expr = re.sub(r"\)\s*([x\d(])", r")*\1", expr)  # )( → )*(
    return expr


def holds(eq: str, x: Fraction) -> bool:
    left, right = eq.split("=")
    env = {"x": x}
    return eval(to_py(left), {}, env) == eval(to_py(right), {}, env)  # noqa: S307 (로컬 검산 전용)


def main() -> int:
    problems = json.loads(PATH.read_text(encoding="utf-8"))
    errors, ids = [], set()
    for p in problems:
        pid = p["id"]
        if pid in ids:
            errors.append(f"{pid}: id 중복")
        ids.add(pid)
        if p["difficulty"] not in (1, 2, 3):
            errors.append(f"{pid}: 난이도 {p['difficulty']}")
        bad = set(p["common_misconceptions"]) - CODES
        if bad:
            errors.append(f"{pid}: 모르는 오개념 코드 {bad}")

        x = Fraction(p["answer"].split("=")[1].strip())
        names = [s["step"] for s in p["solution_steps"]]
        if any(n not in STEPS for n in names):
            errors.append(f"{pid}: 단계 이름 오류 {names}")
        elif names != sorted(names, key=STEPS.index):
            errors.append(f"{pid}: 단계 순서 오류 {names}")

        eqs = [("문제", p["question"])] + [(s["step"], s["work"]) for s in p["solution_steps"] if s["step"] != "검산"]
        for name, eq in eqs:
            try:
                if not holds(eq, x):
                    errors.append(f"{pid} [{name}] {eq}: x = {x}에서 성립 안 함")
                elif holds(eq, x + 1):
                    errors.append(f"{pid} [{name}] {eq}: 해가 하나가 아님")
            except Exception as e:  # noqa: BLE001
                errors.append(f"{pid} [{name}] {eq}: 해석 실패 ({e})")
        if p["solution_steps"][-1]["step"] != "검산":
            errors.append(f"{pid}: 마지막 단계가 검산이 아님")

        print(f"{'✔' if not any(e.startswith(pid) for e in errors) else '✘'} {pid} 난이도{p['difficulty']}  {p['question']:<20} {p['answer']}")

    print(f"\n문제 {len(problems)}개, 오류 {len(errors)}개")
    for e in errors:
        print("  -", e)
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
