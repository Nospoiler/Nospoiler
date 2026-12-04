"""SQLite 연결과 테이블 생성. ORM 없이 sqlite3만 쓴다."""
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

DB_PATH = Path(os.getenv("DB_PATH", "./data/app.db"))
if not DB_PATH.is_absolute():
    DB_PATH = BACKEND_DIR / DB_PATH

SCHEMA = """
-- 교사가 직접 추가한 문제 (문제 은행 problems.json과 같은 형식의 JSON)
CREATE TABLE IF NOT EXISTS custom_problems (
    id   TEXT PRIMARY KEY,
    data TEXT NOT NULL
);

-- 반별 출제 문제
CREATE TABLE IF NOT EXISTS assignments (
    class_id   TEXT NOT NULL,
    problem_id TEXT NOT NULL,
    PRIMARY KEY (class_id, problem_id)
);

-- 학생 1명이 문제 1개를 푸는 세션
CREATE TABLE IF NOT EXISTS sessions (
    session_id    TEXT PRIMARY KEY,
    student_id    TEXT NOT NULL,          -- 1-{반}-{번호}
    class_id      TEXT NOT NULL,
    problem_id    TEXT NOT NULL,
    stage         TEXT NOT NULL DEFAULT 'diagnose',
    hint_level    INTEGER NOT NULL DEFAULT 0,
    step          TEXT,
    solved        INTEGER NOT NULL DEFAULT 0,
    explain_score INTEGER,                -- 설명 미제출이면 NULL (학습률 계산 시 0)
    created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 대화 기록
CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role       TEXT NOT NULL,             -- student | ai
    content    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 막힘/오개념 이벤트 (히트맵, 오개념 집계용)
CREATE TABLE IF NOT EXISTS events (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id    TEXT NOT NULL,
    student_id    TEXT NOT NULL,
    class_id      TEXT NOT NULL,
    step          TEXT,                   -- 막힌 풀이 단계
    misconception TEXT,                   -- 6장 코드 또는 NULL
    created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
"""


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.executescript(SCHEMA)


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()
