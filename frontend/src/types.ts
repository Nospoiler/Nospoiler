// API 계약 (CLAUDE.md 4장) 타입. 계약이 바뀌면 여기도 같이 고친다.

export const STEPS = ['괄호 풀기', '이항', '동류항 정리', '계수로 나누기', '검산'] as const
export type Step = (typeof STEPS)[number]

export type MisconceptionCode =
  | 'SIGN_TRANSPOSE'
  | 'DISTRIBUTE_PARTIAL'
  | 'BOTH_SIDES'
  | 'NEGATIVE_DIVIDE'
  | 'MINUS_PAREN'
  | 'LIKE_TERMS'

export const MISCONCEPTION_LABELS: Record<MisconceptionCode, string> = {
  SIGN_TRANSPOSE: '이항할 때 부호를 안 바꿈',
  DISTRIBUTE_PARTIAL: '분배법칙을 일부 항에만 적용',
  BOTH_SIDES: '양변에 같은 수를 곱하거나 나누지 않음',
  NEGATIVE_DIVIDE: '음수 계수로 나눌 때 부호 실수',
  MINUS_PAREN: '괄호 앞 마이너스 처리 실수',
  LIKE_TERMS: '동류항이 아닌 항을 합침',
}

// GET /problems (학생용: 정답·풀이 없음)
export interface Problem {
  id: string
  title: string
  question: string
  difficulty: number
}

// GET /problems/bank, POST /problems (교사용)
export interface SolutionStep {
  step: Step
  work: string
}
export interface FullProblem extends Problem {
  answer: string
  solution_steps: SolutionStep[]
  common_misconceptions: MisconceptionCode[]
}
export type NewProblem = Omit<FullProblem, 'id'>

// POST /chat, POST /hint
export type Stage = 'diagnose' | 'hint' | 'explain' | 'done'
export interface ChatRequest {
  session_id: string
  student_id: string
  problem_id: string
  message: string
}
export interface ChatResponse {
  reply: string
  hint_level: number
  stage: Stage
  step: Step | null
  misconception: MisconceptionCode | null
  solved: boolean
  independence: number
}

// POST /explain
export interface ExplainResponse {
  score: number
  feedback: string
  misconception: MisconceptionCode | null
}

// GET /dashboard
export interface Dashboard {
  class_id: string
  avg_learning_rate: number
  understood_count: number
  not_understood_count: number
  avg_independence: number
  week_change: number
  avg_explain_score: number
  heatmap: { class_id: string; student_id: string | null; step: Step; stuck_rate: number }[]
  misconceptions: { code: MisconceptionCode; label: string; count: number }[]
  recommendation: string
  students: {
    id: string
    learning_rate: number
    understood: boolean
    independence: number
    avg_score: number
    top_misconception: MisconceptionCode | null
    alert: boolean
  }[]
  trend: { week: string; avg_independence: number }[]
}
