# ── 1단계: 프론트 빌드 ──
FROM node:22-slim AS front
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ── 2단계: 백엔드 + 빌드된 프론트 ──
FROM python:3.12-slim
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=front /app/frontend/dist /app/frontend/dist

# Render 무료 플랜은 디스크가 초기화되므로 시작할 때마다 더미 데이터를 새로 만든다
CMD python scripts/seed_dummy.py && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
