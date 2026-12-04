// 4장 형식의 가짜 응답. VITE_USE_MOCK=true일 때 api.ts가 사용한다.
import type { ChatResponse, Dashboard, ExplainResponse, FullProblem } from '../types'

export const mockBank: FullProblem[] = [
  {
    id: 'eq01',
    title: '이항 연습',
    question: '2x + 3 = 7',
    answer: 'x = 2',
    difficulty: 1,
    solution_steps: [
      { step: '이항', work: '2x = 7 - 3' },
      { step: '동류항 정리', work: '2x = 4' },
      { step: '계수로 나누기', work: 'x = 2' },
      { step: '검산', work: '2(2) + 3 = 7 ✔' },
    ],
    common_misconceptions: ['SIGN_TRANSPOSE'],
  },
  {
    id: 'eq05',
    title: '괄호가 있는 일차방정식',
    question: '2(x + 3) = 14',
    answer: 'x = 4',
    difficulty: 2,
    solution_steps: [
      { step: '괄호 풀기', work: '2x + 6 = 14' },
      { step: '이항', work: '2x = 14 - 6' },
      { step: '동류항 정리', work: '2x = 8' },
      { step: '계수로 나누기', work: 'x = 4' },
      { step: '검산', work: '2(4 + 3) = 14 ✔' },
    ],
    common_misconceptions: ['DISTRIBUTE_PARTIAL', 'SIGN_TRANSPOSE'],
  },
]

export const mockProblems = mockBank.map(({ id, title, question, difficulty }) => ({
  id,
  title,
  question,
  difficulty,
}))

export const mockChatSequence: ChatResponse[] = [
  {
    reply: '정답을 바로 알려주기보다 같이 풀어봐요. 지금까지 어디까지 해봤어요?',
    hint_level: 0,
    stage: 'diagnose',
    step: null,
    misconception: null,
    solved: false,
    independence: 100,
  },
  {
    reply: '괄호 앞의 2는 괄호 안의 x에만 곱해질까요, 3에도 곱해질까요?',
    hint_level: 1,
    stage: 'hint',
    step: '괄호 풀기',
    misconception: 'DISTRIBUTE_PARTIAL',
    solved: false,
    independence: 80,
  },
  {
    reply: '맞아요! 이제 왜 그렇게 풀었는지 자기 말로 설명해 볼까요?',
    hint_level: 1,
    stage: 'explain',
    step: '검산',
    misconception: null,
    solved: true,
    independence: 80,
  },
]

export const mockHint: ChatResponse = {
  reply: '먼저 괄호를 풀어서 2x + 6 = 14로 만들어 보세요.',
  hint_level: 2,
  stage: 'hint',
  step: '괄호 풀기',
  misconception: null,
  solved: false,
  independence: 60,
}

export const mockExplain: ExplainResponse = {
  score: 78,
  feedback: '이항까지 정확해요. 마지막에 2로 나누는 이유도 말해보면 더 좋아요.',
  misconception: null,
}

export const mockDashboard: Dashboard = {
  class_id: 'all',
  avg_learning_rate: 64,
  understood_count: 92,
  not_understood_count: 58,
  avg_independence: 58,
  week_change: 6,
  avg_explain_score: 71,
  heatmap: ['1', '2', '3', '4', '5'].flatMap((c) =>
    (['괄호 풀기', '이항', '동류항 정리', '계수로 나누기', '검산'] as const).map((step) => ({
      class_id: c,
      student_id: null,
      step,
      stuck_rate:
        c === '3' && step === '이항' ? 0.62 : c === '5' && step === '괄호 풀기' ? 0.55 : 0.15 + ((Number(c) * 7 + step.length) % 10) / 50,
    })),
  ),
  misconceptions: [
    { code: 'SIGN_TRANSPOSE', label: '이항할 때 부호를 안 바꿈', count: 12 },
    { code: 'DISTRIBUTE_PARTIAL', label: '분배법칙을 일부 항에만 적용', count: 9 },
    { code: 'LIKE_TERMS', label: '동류항이 아닌 항을 합침', count: 5 },
    { code: 'NEGATIVE_DIVIDE', label: '음수 계수로 나눌 때 부호 실수', count: 4 },
    { code: 'MINUS_PAREN', label: '괄호 앞 마이너스 처리 실수', count: 3 },
  ],
  recommendation: "3반: 다음 수업에서 '이항할 때 부호 변화'를 다시 설명하세요 (12명).",
  students: [
    { id: '1-3-07', learning_rate: 43, understood: false, independence: 45, avg_score: 41, top_misconception: 'SIGN_TRANSPOSE', alert: true },
    { id: '1-3-12', learning_rate: 48, understood: false, independence: 50, avg_score: 46, top_misconception: 'SIGN_TRANSPOSE', alert: true },
    { id: '1-3-01', learning_rate: 82, understood: true, independence: 80, avg_score: 84, top_misconception: null, alert: false },
  ],
  trend: [
    { week: '11월 2주', avg_independence: 41 },
    { week: '11월 3주', avg_independence: 47 },
    { week: '11월 4주', avg_independence: 54 },
    { week: '12월 1주', avg_independence: 60 },
  ],
}
