// 단계별 막힘 히트맵. 담당: 프론트 B
// 전체 탭: 행 = 반 / 반 탭: 행 = 학생 (+ 맨 아래 반 평균), 열 = 풀이 단계 5개, 색 = 막힘률
import { type Dashboard, STEPS, type Step } from '../types'

type HeatRow = Dashboard['heatmap'][number]

interface Props {
  rows: HeatRow[]
  isAll: boolean
  selectedId?: string | null
  onSelect?: (id: string) => void
}

/** 막힘률(0~1) → 칸 색. 20% 미만은 회색, 40% 이상은 굵은 흰 숫자 */
function heatClass(rate: number) {
  if (rate >= 0.6) return 'bg-heat-4 text-white font-bold'
  if (rate >= 0.4) return 'bg-heat-3 text-white font-bold'
  if (rate >= 0.2) return 'bg-heat-2 text-ink'
  return 'bg-canvas text-ink-sub'
}

const pct = (rate: number) => `${Math.round(rate * 100)}%`
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

export default function Heatmap({ rows, isAll, selectedId, onSelect }: Props) {
  // 학생 단위 행이 있으면 학생별로, 없으면 반별로 묶는다 (백엔드가 반 단위만 줘도 안 깨지게)
  const byStudent = !isAll && rows.some((r) => r.student_id)
  const keyOf = (r: HeatRow) => (byStudent ? (r.student_id ?? '') : r.class_id)

  const grid = new Map<string, Partial<Record<Step, number>>>()
  rows.forEach((r) => {
    const k = keyOf(r)
    if (!k) return
    grid.set(k, { ...grid.get(k), [r.step]: r.stuck_rate })
  })
  const rowKeys = [...grid.keys()].sort()

  if (rowKeys.length === 0) {
    return <div className="py-8 text-center text-sm text-ink-sub">아직 풀이 기록이 없어요.</div>
  }

  const colAvg = STEPS.map((step) =>
    avg(rowKeys.map((k) => grid.get(k)?.[step]).filter((v): v is number => v !== undefined)),
  )
  const worstIdx = colAvg.indexOf(Math.max(...colAvg))
  const worstStep = STEPS[worstIdx]
  const highCount = rowKeys.filter((k) => (grid.get(k)?.[worstStep] ?? 0) >= 0.6).length
  const rowLabel = (k: string) => (byStudent ? k : `${k}반`)

  return (
    <div>
      <div className="mb-3 flex items-center gap-2 rounded-lg bg-alert-soft px-3 py-2 text-sm text-alert">
        <span className="h-2 w-2 shrink-0 rounded-full bg-alert" />
        <span>
          <b>{worstStep}</b> 단계에서 막히는 {byStudent ? '학생' : '반'}이 가장 많아요 · 평균 {pct(colAvg[worstIdx])}
          {byStudent && highCount > 0 && ` · ${rowKeys.length}명 중 ${highCount}명이 60% 이상`}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1 text-center text-xs">
          <thead>
            <tr className="text-ink-sub">
              <th className="w-20 text-left font-normal">{byStudent ? '학생' : '반'}</th>
              {STEPS.map((step, i) => (
                <th key={step} className="font-normal">
                  <span className={i === worstIdx ? 'font-semibold text-alert' : ''}>{step}</span>
                  {i === worstIdx && (
                    <span className="ml-1 rounded bg-alert px-1 py-0.5 text-[10px] text-white">가장 막힘</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowKeys.map((k) => {
              const clickable = byStudent && onSelect
              const selected = selectedId === k
              return (
                <tr
                  key={k}
                  onClick={clickable ? () => onSelect(k) : undefined}
                  className={clickable ? 'cursor-pointer' : ''}
                >
                  <td className={`text-left text-ink-sub ${selected ? 'font-bold text-brand' : ''}`}>
                    {rowLabel(k)}
                  </td>
                  {STEPS.map((step, i) => {
                    const v = grid.get(k)?.[step]
                    return (
                      <td
                        key={step}
                        className={`h-9 rounded-md ${v === undefined ? 'bg-white text-ink-sub' : heatClass(v)} ${
                          i === worstIdx ? 'ring-2 ring-alert' : ''
                        } ${selected ? 'outline-2 outline-brand' : ''}`}
                      >
                        {v === undefined ? '–' : pct(v)}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
            {byStudent && (
              <tr>
                <td className="pt-1 text-left font-semibold text-ink">반 평균</td>
                {colAvg.map((v, i) => (
                  <td
                    key={STEPS[i]}
                    className={`h-10 rounded-md text-sm ${heatClass(v)} ${i === worstIdx ? 'ring-2 ring-alert' : ''}`}
                  >
                    {pct(v)}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-2 flex items-center justify-end gap-1 text-[11px] text-ink-sub">
        막힘률 낮음
        {[0, 0.2, 0.4, 0.6].map((v) => (
          <span key={v} className={`h-3 w-5 rounded-sm ${heatClass(v)}`} />
        ))}
        높음
      </div>
    </div>
  )
}
