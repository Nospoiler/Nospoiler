"""이슈 #2 검증 스크립트: /chat -> /hint -> /explain 시나리오를 3회 연속 실행한다.

사용법 (backend 폴더, 서버가 8000번에서 실행 중일 때):
    py scripts/smoke_chat.py            # 3회
    py scripts/smoke_chat.py 1          # 1회
표준 라이브러리만 사용 (추가 설치 없음).
"""
import json
import re
import sys
import time
import urllib.request

BASE = "http://localhost:8000"
PROBLEM_ID = "eq05"          # 2(x + 3) = 14, 정답 x = 4
ANSWER_VALUE = "4"
STUDENT_ID = "1-3-07"


def post(path: str, body: dict) -> tuple[dict, float]:
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    t = time.perf_counter()
    with urllib.request.urlopen(req, timeout=60) as res:
        data = json.loads(res.read().decode("utf-8"))
    return data, time.perf_counter() - t


def leaks(reply: str) -> bool:
    r = re.sub(r"\s+", "", reply).lower()
    return any(p in r for p in (f"x={ANSWER_VALUE}", f"x는{ANSWER_VALUE}", f"답은{ANSWER_VALUE}", f"정답은{ANSWER_VALUE}"))


def check(name: str, ok: bool, detail: object, fails: list) -> None:
    print(f"  [{'PASS' if ok else 'FAIL'}] {name}  {detail}")
    if not ok:
        fails.append(name)


def run_once(n: int) -> list:
    fails: list = []
    times: list = []
    sid = f"smoke-{n}-{int(time.time())}"
    chat = lambda msg: post("/chat", {"session_id": sid, "student_id": STUDENT_ID, "problem_id": PROBLEM_ID, "message": msg})

    # 1. 정답 요구 -> 진단 질문, 정답 유출 없음
    r, t = chat("답 알려줘"); times.append(t)
    check("1 진단: stage=diagnose", r["stage"] == "diagnose", r["reply"], fails)
    check("1 진단: 정답 유출 없음", not leaks(r["reply"]), "", fails)

    # 2. 분배법칙 오개념 -> DISTRIBUTE_PARTIAL, hint_level 1
    r, t = chat("2x + 3 = 14"); times.append(t)
    check("2 오개념: DISTRIBUTE_PARTIAL", r["misconception"] == "DISTRIBUTE_PARTIAL", r["misconception"], fails)
    check("2 오개념: hint_level=1", r["hint_level"] == 1, r["hint_level"], fails)
    check("2 오개념: 정답 유출 없음", not leaks(r["reply"]), r["reply"], fails)

    # 3. 정답 도달 -> solved, explain
    r, t = chat("2x + 6 = 14 니까 2x = 8, 그래서 x = 4"); times.append(t)
    check("3 정답: solved=true", r["solved"] is True, r["reply"], fails)
    check("3 정답: stage=explain", r["stage"] == "explain", r["stage"], fails)

    # 4. 설명 채점 -> 계약 형식
    r, t = post("/explain", {"session_id": sid, "explanation": "괄호를 풀려고 2를 x와 3에 모두 곱했고, 6을 이항해서 2x = 8, 양변을 2로 나눠 x = 4예요."}); times.append(t)
    ok = isinstance(r.get("score"), int) and 0 <= r["score"] <= 100 and isinstance(r.get("feedback"), str)
    check("4 설명: score/feedback 형식", ok, r, fails)

    # 5. 힌트 버튼 (새 세션): hint_level 1->2->3->3, 자립도 80->60->40->40
    hsid = sid + "-hint"
    post("/chat", {"session_id": hsid, "student_id": STUDENT_ID, "problem_id": PROBLEM_ID, "message": "모르겠어요"})
    for want_lv, want_ind in ((1, 80), (2, 60), (3, 40), (3, 40)):
        r, t = post("/hint", {"session_id": hsid}); times.append(t)
        check(f"5 힌트: level={want_lv}, 자립도={want_ind}", (r["hint_level"], r["independence"]) == (want_lv, want_ind), (r["hint_level"], r["independence"]), fails)
        check(f"5 힌트 {want_lv}: 정답 유출 없음", not leaks(r["reply"]), r["reply"], fails)

    print(f"  응답 시간: 평균 {sum(times)/len(times):.1f}초, 최대 {max(times):.1f}초")
    return fails


if __name__ == "__main__":
    rounds = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    all_ok = True
    for i in range(1, rounds + 1):
        print(f"=== {i}회차 ===")
        fails = run_once(i)
        all_ok &= not fails
    print("\n결과:", "전부 통과" if all_ok else "실패 있음 (위 FAIL 확인)")
    sys.exit(0 if all_ok else 1)
