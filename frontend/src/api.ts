// 백엔드 호출. VITE_USE_MOCK=true면 src/mocks 데이터를 돌려준다.
import type {
  ChatRequest,
  ChatResponse,
  Dashboard,
  ExplainResponse,
  FullProblem,
  NewProblem,
  Problem,
} from './types'
import * as mock from './mocks'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

const delay = <T,>(v: T, ms = 400) => new Promise<T>((r) => setTimeout(() => r(v), ms))

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) throw new Error(`요청 실패 (${res.status})`)
  return res.json() as Promise<T>
}

const post = <T,>(path: string, body: unknown) =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body) })

let mockChatIdx = 0

export const api = {
  getProblems: (classId: string) =>
    USE_MOCK ? delay<Problem[]>(mock.mockProblems) : request<Problem[]>(`/problems?class_id=${classId}`),

  getBank: () => (USE_MOCK ? delay<FullProblem[]>(mock.mockBank) : request<FullProblem[]>('/problems/bank')),

  addProblem: (p: NewProblem) =>
    USE_MOCK ? delay({ id: `t${Date.now() % 1000}` }) : post<{ id: string }>('/problems', p),

  assign: (classId: string, problemIds: string[]) =>
    USE_MOCK ? delay({ ok: true }) : post<{ ok: boolean }>('/assign', { class_id: classId, problem_ids: problemIds }),

  chat: (req: ChatRequest) =>
    USE_MOCK
      ? delay(mock.mockChatSequence[Math.min(mockChatIdx++, mock.mockChatSequence.length - 1)])
      : post<ChatResponse>('/chat', req),

  hint: (sessionId: string) =>
    USE_MOCK ? delay(mock.mockHint) : post<ChatResponse>('/hint', { session_id: sessionId }),

  explain: (sessionId: string, explanation: string) =>
    USE_MOCK
      ? delay(mock.mockExplain)
      : post<ExplainResponse>('/explain', { session_id: sessionId, explanation }),

  getDashboard: (classId: string) =>
    USE_MOCK
      ? delay<Dashboard>({ ...mock.mockDashboard, class_id: classId })
      : request<Dashboard>(`/dashboard?class_id=${classId}`),

  /** 새 문제를 시작할 때 mock 대화 순서를 처음으로 돌린다 */
  resetMock: () => {
    mockChatIdx = 0
  },
}
