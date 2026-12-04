// 교사 대시보드 (CLAUDE.md 10장). 담당: 프론트 B
// 뼈대: 반 탭 + 요약 카드 + 추천 박스 + 학생 목록 + 문제 출제 패널.
// TODO(프론트 B): 히트맵 컴포넌트, Recharts 자립도 추이 차트, 학생 상세
import { useEffect, useState } from 'react'
import { api } from '../api'
import AssignPanel from '../components/AssignPanel'
import type { Dashboard } from '../types'

const TABS = [
  { id: 'all', label: '전체' },
  ...[1, 2, 3, 4, 5].map((n) => ({ id: String(n), label: `${n}반` })),
]

function Card({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="text-xs text-slate-500">{title}</div>
      <div className="text-2xl font-bold">{value}</div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </div>
  )
}

export default function TeacherPage() {
  const [tab, setTab] = useState('all')
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState(false)
  const [showAssign, setShowAssign] = useState(false)

  const load = () => {
    setError(false)
    api.getDashboard(tab).then(setData).catch(() => setError(true))
  }
  useEffect(load, [tab])

  const students = data ? [...data.students].sort((a, b) => Number(b.alert) - Number(a.alert)) : []

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <div className="flex items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded px-3 py-1.5 text-sm ${tab === t.id ? 'bg-indigo-600 text-white' : 'bg-white border'}`}
          >
            {t.label}
          </button>
        ))}
        <button onClick={load} className="ml-auto rounded border bg-white px-3 py-1.5 text-sm">
          새로고침
        </button>
        <button onClick={() => setShowAssign(true)} className="rounded bg-emerald-600 px-3 py-1.5 text-sm text-white">
          문제 출제
        </button>
      </div>

      {error && <div className="rounded bg-rose-50 p-3 text-sm text-rose-700">대시보드를 불러오지 못했어요. 새로고침해 주세요.</div>}

      {data && (
        <>
          <div className="grid grid-cols-4 gap-3">
            <Card
              title="평균 학습률"
              value={`${data.avg_learning_rate}%`}
              sub={`이해 ${data.understood_count}명 · 미이해 ${data.not_understood_count}명`}
            />
            <Card
              title="평균 자립도"
              value={`${data.avg_independence}`}
              sub={`지난주 대비 ${data.week_change >= 0 ? '+' : ''}${data.week_change}`}
            />
            <Card title="평균 설명 점수" value={`${data.avg_explain_score}점`} />
            <Card title="관심 필요 학생" value={`${data.students.filter((s) => s.alert).length}명`} />
          </div>

          {/* 시연 하이라이트 */}
          <div className="rounded-2xl border-2 border-indigo-400 bg-indigo-50 p-6">
            <div className="text-sm font-semibold text-indigo-700">다음 수업 추천</div>
            <div className="mt-1 text-2xl font-bold">{data.recommendation}</div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 rounded-xl border bg-white p-4">
              <div className="mb-2 font-semibold">단계별 막힘률 히트맵</div>
              {/* TODO(프론트 B): 행 = 반(전체) 또는 학생(반 탭), 열 = STEPS, 색 = stuck_rate */}
              <div className="text-sm text-slate-400">히트맵 자리 ({data.heatmap.length}칸)</div>
            </div>
            <div className="rounded-xl border bg-white p-4">
              <div className="mb-2 font-semibold">오개념 TOP 5</div>
              <ol className="space-y-1 text-sm">
                {data.misconceptions.slice(0, 5).map((m) => (
                  <li key={m.code} className="flex justify-between">
                    <span>{m.label}</span>
                    <b>{m.count}</b>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4">
            <div className="mb-2 font-semibold">자립도 추이 (4주)</div>
            {/* TODO(프론트 B): Recharts LineChart */}
            <div className="text-sm text-slate-400">
              {data.trend.map((t) => `${t.week}: ${t.avg_independence}`).join(' → ')}
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4">
            <div className="mb-2 font-semibold">학생 목록</div>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th>ID</th>
                  <th>학습률</th>
                  <th>이해</th>
                  <th>자립도</th>
                  <th>설명 점수</th>
                  <th>주요 오개념</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className={`border-t ${s.alert ? 'bg-rose-50' : ''}`}>
                    <td className="py-1">{s.alert && '⚠ '}{s.id}</td>
                    <td>{s.learning_rate}%</td>
                    <td>{s.understood ? '이해' : '미이해'}</td>
                    <td>{s.independence}</td>
                    <td>{s.avg_score}</td>
                    <td>{s.top_misconception ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {showAssign && <AssignPanel onClose={() => setShowAssign(false)} />}
    </div>
  )
}
