# 소크라테스반 (팀 노스포일러)

중학교 1학년 일차방정식 소크라테스식 AI 튜터 + 교사 대시보드

## 실행

```bash
# 백엔드 (Windows에서는 python 대신 py)
cd backend
py -m pip install -r requirements.txt
cp .env.example .env          # API 키 입력 (키가 없어도 기본 응답으로 동작)
py scripts/seed_dummy.py
py -m uvicorn app.main:app --reload --port 8000

# 프론트
cd frontend
npm install
cp .env.example .env          # VITE_USE_MOCK=true면 백엔드 없이 mock으로 동작
npm run dev                   # http://localhost:5173
```

## 담당 파일

| 역할 | 파일 |
|---|---|
| PM | `backend/app/prompts.py`, `backend/data/problems.json` (10~15문제, 검산 필수) |
| 백엔드 A | `main.py`, `llm.py`, `routers/chat.py`, `routers/problems.py`, `services/session.py` |
| 백엔드 B | `scripts/seed_dummy.py`, `routers/dashboard.py`, `services/aggregate.py` |
| 프론트 A | `src/pages/StudentPage.tsx` |
| 프론트 B | `src/pages/TeacherPage.tsx`, `src/components/AssignPanel.tsx`, 차트 |

API 타입은 `frontend/src/types.ts`, mock 응답은 `frontend/src/mocks/index.ts`.
`TODO(담당)` 주석을 검색하면 남은 작업이 보입니다.

## 규칙
- `.env`는 커밋하지 않는다
- 브랜치에서 작업 후 `main`에 합치기 (`feat/...`, `fix/...`)
- 커밋 접두사 `feat:` `fix:` `chore:`
