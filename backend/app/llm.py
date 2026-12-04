"""LLM 호출 래퍼. 항상 JSON(dict)을 돌려준다.

call_json(system, user, fallback):
  - 응답에서 JSON을 파싱, 실패하면 1회 재시도
  - 그래도 실패하면(키 없음, 네트워크 오류 포함) fallback을 그대로 돌려준다 → 데모 중 화면이 깨지지 않음
"""
import json
import logging
import os
import re

from . import db  # noqa: F401  (.env 로드)

log = logging.getLogger("llm")

PROVIDER = os.getenv("LLM_PROVIDER", "anthropic").strip().lower()
MODEL = os.getenv("LLM_MODEL", "").strip()
DEFAULT_MODELS = {"anthropic": "claude-sonnet-5-5"}


def _model() -> str:
    m = MODEL or DEFAULT_MODELS.get(PROVIDER, "")
    if not m:
        raise RuntimeError(f"LLM_MODEL이 비어 있습니다 (provider={PROVIDER})")
    return m


def _call_raw(system: str, user: str) -> str:
    if PROVIDER == "anthropic":
        import anthropic

        client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
        res = client.messages.create(
            model=_model(),
            max_tokens=1024,
            system=system,
            messages=[{"role": "user", "content": user}],
        )
        return "".join(b.text for b in res.content if b.type == "text")

    if PROVIDER == "openai":
        from openai import OpenAI

        client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        res = client.chat.completions.create(
            model=_model(),
            response_format={"type": "json_object"},
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
        )
        return res.choices[0].message.content or ""

    if PROVIDER == "gemini":
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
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


def call_json(system: str, user: str, fallback: dict) -> dict:
    for attempt in range(2):  # 최초 1회 + 재시도 1회
        try:
            return _parse(_call_raw(system, user))
        except Exception as e:  # noqa: BLE001
            log.warning("LLM 실패 (%s회차): %s", attempt + 1, e)
    return dict(fallback)
