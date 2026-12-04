// 교사 대시보드 전용 mock (프론트 B). 공용 mocks/index.ts는 건드리지 않는다.
// 반 탭에서 학생별 히트맵을 그리려고 heatmap 행에 student_id를 추가로 넣는다.
import { MISCONCEPTION_LABELS, STEPS, type Dashboard, type MisconceptionCode } from '../types'

/** 공용 Dashboard 타입 + 히트맵 행의 선택 필드 student_id (백엔드와 합의 전까지 교사 화면에서만 사용) */
export type TeacherDashboard = Omit<Dashboard, 'heatmap'> & {
  heatmap: (Dashboard['heatmap'][number] & { student_id?: string })[]
}

// ---------------------------------------------------------------------------
// 교사 대시보드 mock
// 시연 시나리오: 3반 '이항' 칸이 가장 진하게(62%), 3반 자립도 41 → 60
// ---------------------------------------------------------------------------
type StudentRow = Dashboard['students'][number]
type HeatRow = TeacherDashboard['heatmap'][number]

const STEP_LIST = STEPS

interface MockStudent extends StudentRow {
  steps: number[] // STEPS 순서대로 막힘률 (0~1)
}

const s = (
  id: string,
  learning_rate: number,
  independence: number,
  avg_score: number,
  top_misconception: MisconceptionCode | null,
  steps: number[],
): MockStudent => ({
  id,
  learning_rate,
  understood: learning_rate >= 60,
  independence,
  avg_score,
  top_misconception,
  alert: learning_rate < 50,
  steps,
})

// 반별 학생 표본 (Figma 시안의 3반 숫자 그대로)
const CLASS_STUDENTS: Record<string, MockStudent[]> = {
  '1': [
    s('1-1-02', 72, 70, 75, null, [0.1, 0.2, 0.1, 0.1, 0.0]),
    s('1-1-05', 55, 58, 60, 'LIKE_TERMS', [0.1, 0.2, 0.4, 0.1, 0.1]),
    s('1-1-09', 81, 82, 80, null, [0.0, 0.1, 0.1, 0.1, 0.0]),
    s('1-1-14', 64, 62, 66, 'NEGATIVE_DIVIDE', [0.1, 0.2, 0.1, 0.3, 0.1]),
  ],
  '2': [
    s('1-2-01', 68, 66, 70, null, [0.1, 0.2, 0.2, 0.1, 0.1]),
    s('1-2-06', 47, 44, 49, 'SIGN_TRANSPOSE', [0.2, 0.5, 0.2, 0.2, 0.1]),
    s('1-2-11', 75, 72, 78, null, [0.1, 0.1, 0.1, 0.2, 0.0]),
    s('1-2-18', 59, 60, 58, 'LIKE_TERMS', [0.1, 0.2, 0.4, 0.1, 0.1]),
  ],
  '3': [
    s('1-3-07', 43, 45, 41, 'SIGN_TRANSPOSE', [0.1, 0.9, 0.3, 0.2, 0.1]),
    s('1-3-12', 48, 50, 46, 'SIGN_TRANSPOSE', [0.2, 0.8, 0.2, 0.4, 0.1]),
    s('1-3-21', 52, 55, 54, 'DISTRIBUTE_PARTIAL', [0.1, 0.7, 0.5, 0.2, 0.2]),
    s('1-3-03', 66, 64, 68, null, [0.3, 0.62, 0.2, 0.1, 0.1]),
    s('1-3-15', 61, 63, 65, 'LIKE_TERMS', [0.1, 0.4, 0.1, 0.3, 0.0]),
    s('1-3-01', 82, 80, 84, null, [0.0, 0.3, 0.1, 0.1, 0.1]),
  ],
  '4': [
    s('1-4-03', 70, 68, 72, null, [0.1, 0.2, 0.1, 0.2, 0.1]),
    s('1-4-08', 62, 60, 64, 'NEGATIVE_DIVIDE', [0.1, 0.2, 0.1, 0.4, 0.1]),
    s('1-4-13', 77, 75, 79, null, [0.0, 0.1, 0.2, 0.1, 0.0]),
    s('1-4-20', 58, 57, 60, 'MINUS_PAREN', [0.3, 0.2, 0.1, 0.2, 0.1]),
  ],
  '5': [
    s('1-5-04', 45, 42, 47, 'DISTRIBUTE_PARTIAL', [0.7, 0.3, 0.2, 0.1, 0.1]),
    s('1-5-10', 63, 61, 65, 'MINUS_PAREN', [0.5, 0.2, 0.1, 0.2, 0.1]),
    s('1-5-16', 71, 70, 73, null, [0.4, 0.1, 0.1, 0.1, 0.0]),
    s('1-5-22', 57, 55, 59, 'DISTRIBUTE_PARTIAL', [0.6, 0.2, 0.2, 0.1, 0.1]),
  ],
}

const CLASS_TREND: Record<string, number[]> = {
  '1': [52, 55, 60, 63],
  '2': [45, 48, 52, 55],
  '3': [41, 47, 54, 60],
  '4': [50, 54, 57, 61],
  '5': [40, 44, 49, 53],
}
const WEEKS = ['11월 2주', '11월 3주', '11월 4주', '12월 1주']

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
const round2 = (x: number) => Math.round(x * 100) / 100

const toStudentRow = ({ steps: _steps, ...rest }: MockStudent): StudentRow => rest

const studentHeat = (classId: string, st: MockStudent): HeatRow[] =>
  STEP_LIST.map((step, i) => ({ class_id: classId, student_id: st.id, step, stuck_rate: st.steps[i] }))

const classHeat = (classId: string): HeatRow[] =>
  STEP_LIST.map((step, i) => ({
    class_id: classId,
    step,
    stuck_rate: round2(avg(CLASS_STUDENTS[classId].map((st) => st.steps[i]))),
  }))

function countMisconceptions(students: MockStudent[], scale: number) {
  const counts = new Map<MisconceptionCode, number>()
  students.forEach((st) => {
    if (st.top_misconception) counts.set(st.top_misconception, (counts.get(st.top_misconception) ?? 0) + 1)
  })
  // 표본 학생 수가 적어서 실제 반 인원(약 30명) 규모로 부풀린다
  return (Object.keys(MISCONCEPTION_LABELS) as MisconceptionCode[])
    .map((code) => ({ code, label: MISCONCEPTION_LABELS[code], count: Math.round((counts.get(code) ?? 0) * scale) }))
    .filter((m) => m.count > 0)
    .sort((a, b) => b.count - a.count)
}

export function mockDashboardFor(classId: string): TeacherDashboard {
  const isAll = !(classId in CLASS_STUDENTS)
  const classIds = isAll ? Object.keys(CLASS_STUDENTS) : [classId]
  const students = classIds.flatMap((c) => CLASS_STUDENTS[c])
  const trendRows = classIds.map((c) => CLASS_TREND[c])
  const headcount = 30 * classIds.length
  const lr = Math.round(avg(students.map((st) => st.learning_rate)))
  const understood = Math.round((headcount * students.filter((st) => st.understood).length) / students.length)
  const trend = WEEKS.map((week, i) => ({ week, avg_independence: Math.round(avg(trendRows.map((t) => t[i]))) }))

  const misconceptions =
    classId === '3' || isAll
      ? [
          { code: 'SIGN_TRANSPOSE' as const, label: MISCONCEPTION_LABELS.SIGN_TRANSPOSE, count: 12 },
          { code: 'DISTRIBUTE_PARTIAL' as const, label: MISCONCEPTION_LABELS.DISTRIBUTE_PARTIAL, count: isAll ? 9 : 7 },
          { code: 'LIKE_TERMS' as const, label: MISCONCEPTION_LABELS.LIKE_TERMS, count: isAll ? 5 : 4 },
          { code: 'NEGATIVE_DIVIDE' as const, label: MISCONCEPTION_LABELS.NEGATIVE_DIVIDE, count: isAll ? 4 : 3 },
          { code: 'MINUS_PAREN' as const, label: MISCONCEPTION_LABELS.MINUS_PAREN, count: isAll ? 3 : 2 },
        ]
      : countMisconceptions(students, 4)

  const top = misconceptions[0]
  const recommendation =
    isAll || classId === '3'
      ? "3반: 다음 수업에서 '이항할 때 부호 변화'를 다시 설명하세요 (12명)."
      : top
        ? `${classId}반: 다음 수업에서 '${top.label}' 부분을 다시 짚어 주세요 (${top.count}명).`
        : `${classId}반: 크게 막히는 단계가 없어요. 심화 문제를 출제해 보세요.`

  return {
    class_id: classId,
    avg_learning_rate: lr,
    understood_count: understood,
    not_understood_count: headcount - understood,
    avg_independence: trend[trend.length - 1].avg_independence,
    week_change: trend[trend.length - 1].avg_independence - trend[trend.length - 2].avg_independence,
    avg_explain_score: Math.round(avg(students.map((st) => st.avg_score))),
    heatmap: isAll ? classIds.flatMap(classHeat) : students.flatMap((st) => studentHeat(classId, st)),
    misconceptions,
    recommendation,
    students: students.map(toStudentRow),
    trend,
  }
}

