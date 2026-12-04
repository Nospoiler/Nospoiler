"""LLM 호출 래퍼. 항상 JSON(dict)을 돌려준다.

call_json(system, user, fallback):
  - 응답에서 JSON을 파싱, 실패하면 1회 재시도 (단, 시간 초과는 재시도 없이 바로 fallback)
  - 그래도 실패하면(키 없음, 네트워크 오류 포함) fallback을 그대로 돌려준다 → 데모 중 화면이 깨지지 않음
"""
import json
import logging
import os
import re
import time

from . import db  # noqa: F401  (.env 로드)

log = logging.getLogger("llm")

PROVIDER = os.getenv("LLM_PROVIDER", "anthropic").strip().lower()
MODEL = os.getenv("LLM_MODEL", "").strip()
# LLM_MODEL을 비웠을 때 쓰는 기본 모델 (팀은 render.yaml/.env에서 LLM_MODEL을 지정해서 씀)
DEFAULT_MODELS = {
    "anthropic": "claude-sonnet-5-5",
    "openai": "gpt-4.1-mini",
    "gemini": "gemini-2.5-flash",
}
# 호출 1회 제한 시간(초). 넘으면 재시도 없이 fallback → 최악의 대기 시간도 약 TIMEOUT초.
# SDK 자체 재시도도 끈다 (켜 두면 재시도가 겹쳐 수십 초 멈출 수 있음).
TIMEOUT = float(os.getenv("LLM_TIMEOUT", "15"))
# 응답 최대 토큰. 생각(thinking) 토큰까지 포함하는 모델에서 JSON이 잘리지 않게 넉넉히.
MAX_TOKENS = 4000


def _model() -> str:
    m = MODEL or DEFAULT_MODELS.get(PROVIDER, "")
    if not m:
        raise RuntimeError(f"LLM_MODEL이 비어 있습니다 (provider={PROVIDER})")
    return m


def _call_raw(system: str, user: str) -> str:
    if PROVIDER == "anthropic":
        import anthropic

        client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"), timeout=TIMEOUT, max_retries=0)
        res = client.messages.create(
            model=_model(),
            max_tokens=MAX_TOKENS,
            system=system,
            messages=[{"role": "user", "content": user}],
        )
        return "".join(b.text for b in res.content if b.type == "text")

    if PROVIDER == "openai":
        from openai import OpenAI

        client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"), timeout=TIMEOUT, max_retries=0)
        res = client.chat.completions.create(
            model=_model(),
            response_format={"type": "json_object"},
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
        )
        return res.choices[0].message.content or ""

    if PROVIDER == "gemini":
        from google import genai
        from google.genai import types

        client = genai.Client(
            api_key=os.getenv("GEMINI_API_KEY"),
            http_options=types.HttpOptions(timeout=int(TIMEOUT * 1000)),  # 밀리초 단위
        )
        res = client.models.generate_content(
            model=_model(),
            contents=user,
            config=types.GenerateContentConfig(
                system_instruction=system, response_mime_type="application/json"
            ),
        )
        return res.text or ""

    raise RuntimeError(f"알 수 없는 LLM_PROVIDER: {PROVIDER}")


def _parse(text: str) -> dict:
    text = text.strip()
    # ```json ... ``` 코드블록이나 앞뒤 설명이 붙어 와도 첫 { ~ 마지막 } 만 파싱
    m = re.search(r"\{.*\}", text, re.DOTALL)
    if not m:
        raise ValueError("JSON 없음")
    data = json.loads(m.group(0))
    if not isinstance(data, dict):
        raise ValueError("JSON 객체가 아님")
    return data


def _is_timeout(e: Exception) -> bool:
    """제공자마다 예외 이름이 달라서 이름/메시지로 판별 (APITimeoutError, ReadTimeout, DeadlineExceeded 등)"""
    text = f"{type(e).__name__} {e}".lower()
    return any(k in text for k in ("timeout", "timed out", "deadline"))


def call_json(system: str, user: str, fallback: dict) -> dict:
    for attempt in range(2):  # 최초 1회 + 재시도 1회
        t = time.perf_counter()
        try:
            result = _parse(_call_raw(system, user))
            log.info("LLM 응답 %.1f초 (%s회차)", time.perf_counter() - t, attempt + 1)
            return result
        except Exception as e:  # noqa: BLE001
            log.warning("LLM 실패 %.1f초 (%s회차): %s", time.perf_counter() - t, attempt + 1, e)
            if _is_timeout(e):
                break  # 시간 초과는 재시도하면 화면이 더 오래 멈추므로 바로 기본 응답
    return dict(fallback)
