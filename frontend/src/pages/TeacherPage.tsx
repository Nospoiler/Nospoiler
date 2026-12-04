// 교사 대시보드 (CLAUDE.md 10장). 담당: 프론트 B
// 반 탭 + 요약 카드 + 다음 수업 추천(시연 하이라이트) + 히트맵 + 오개념 TOP5 + 자립도 추이 + 학생 목록/상세 + 문제 출제
import { useEffect, useState } from 'react'
import { api } from '../api'
import AssignPanel from '../components/AssignPanel'
import Heatmap from '../components/Heatmap'
import TrendChart from '../components/TrendChart'
import { mockDashboardFor, type TeacherDashboard as Dashboard } from '../mocks/teacherDashboard'
import { MISCONCEPTION_LABELS, STEPS } from '../types'

// mock 모드면 교사 화면 전용 mock(반마다 다른 데이터), 아니면 실제 백엔드
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
const fetchDashboard = (classId: string): Promise<Dashboard> =>
  USE_MOCK
    ? new Promise((resolve) => setTimeout(() => resolve(mockDashboardFor(classId)), 400))
    : api.getDashboard(classId)

const TABS = [
  { id: 'all', label: '전체' },
  ...[1, 2, 3, 4, 5].map((n) => ({ id: String(n), label: `${n}반` })),
]

type Student = Dashboard['students'][number]

function Card({ title, value, sub, warn }: { title: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-4 ${warn ? 'border-rose-200' : 'border-slate-200'}`}>
      <div className="text-xs text-slate-500">{title}</div>
      <div className={`mt-1 text-2xl font-bold ${warn ? 'text-rose-600' : ''}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </div>
  )
}

function StudentDetail({ student, data }: { student: Student; data: Dashboard }) {
  const rows = data.heatmap.filter((r) => r.student_id === student.id)
  return (
    <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-sm">
      <div className="space-y-1">
        <div>
          학습률 <b>{student.learning_rate}%</b> ({student.understood ? '이해' : '미이해'})
        </div>
        <div>
          자립도 <b>{student.independence}</b> · 설명 점수 <b>{student.avg_score}점</b>
        </div>
        <div>
          주요 오개념{' '}
          <b className={student.top_misconception ? 'text-rose-700' : ''}>
            {student.top_misconception ? MISCONCEPTION_LABELS[student.top_misconception] : '없음'}
          </b>
        </div>
        {student.alert && (
          <div className="mt-2 rounded bg-rose-100 px-2 py-1 text-xs text-rose-800">
            학습률 50% 미만이거나 같은 오개념을 3번 이상 반복했어요. 개별 지도가 필요해요.
          </div>
        )}
      </div>
      <div className="space-y-1">
        <div className="text-xs text-slate-500">단계별 막힘률</div>
        {rows.length === 0 ? (
          <div className="text-xs text-slate-400">단계별 기록이 없어요.</div>
        ) : (
          STEPS.map((step) => {
            const v = rows.find((r) => r.step === step)?.stuck_rate ?? 0
            return (
              <div key={step} className="flex items-center gap-2 text-xs">
                <span className="w-20 shrink-0 text-slate-600">{step}</span>
                <div className="h-2 flex-1 rounded bg-slate-200">
                  <div
                    className={`h-2 rounded ${v >= 0.6 ? 'bg-red-600' : v >= 0.3 ? 'bg-rose-400' : 'bg-slate-400'}`}
                    style={{ width: `${Math.round(v * 100)}%` }}
                  />
                </div>
                <span className="w-9 text-right">{Math.round(v * 100)}%</span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default function TeacherPage() {
  const [tab, setTab] = useState('all')
  const [data, setData] = useState<Dashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [showAssign, setShowAssign] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    // 탭을 빠르게 바꿀 때 늦게 온 이전 응답이 화면을 덮어쓰지 않게 한다
    let ignore = false
    fetchDashboard(tab)
      .then((d) => {
        if (!ignore) setData(d)
      })
      .catch(() => {
        if (!ignore) setError(true)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [tab, reloadKey])

  const startLoading = () => {
    setLoading(true)
    setError(false)
  }
  const changeTab = (id: string) => {
    if (id === tab) return
    startLoading()
    setTab(id)
    setSelectedId(null)
  }
  const reload = () => {
    startLoading()
    setReloadKey((k) => k + 1)
  }

  const isAll = tab === 'all'
  const students = data
    ? [...data.students].sort((a, b) => Number(b.alert) - Number(a.alert) || a.learning_rate - b.learning_rate)
    : []
  const maxMis = Math.max(1, ...(data?.misconceptions.map((m) => m.count) ?? []))
  const toggleStudent = (id: string) => setSelectedId((cur) => (cur === id ? null : id))

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-2 text-xl font-bold">학습 대시보드</h2>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => changeTab(t.id)}
            className={`rounded-full px-3 py-1.5 text-sm ${
              tab === t.id ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
        <button
          onClick={reload}
          className="ml-auto rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
        >
          {loading ? '불러오는 중…' : '↻ 새로고침'}
        </button>
        <button onClick={() => setShowAssign(true)} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white">
          + 문제 출제
        </button>
      </div>

      {error && (
        <div className="rounded bg-rose-50 p-3 text-sm text-rose-700">대시보드를 불러오지 못했어요. 새로고침해 주세요.</div>
      )}

      {!data && !error && <div className="py-20 text-center text-slate-400">대시보드를 불러오는 중이에요…</div>}

      {data && (
        <div className={`space-y-4 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Card
              title="평균 학습률"
              value={`${data.avg_learning_rate}%`}
              sub={`이해 ${data.understood_count}명 · 미이해 ${data.not_understood_count}명`}
            />
            <Card
              title="평균 자립도"
              value={`${data.avg_independence}`}
              sub={`지난주 대비 ${data.week_change >= 0 ? '▲ +' : '▼ '}${data.week_change}`}
            />
            <Card title="평균 설명 점수" value={`${data.avg_explain_score}점`} sub="자기 말로 설명한 점수 평균" />
            <Card
              title="관심 필요 학생"
              value={`${data.students.filter((s) => s.alert).length}명`}
              sub="학습률 50% 미만 또는 같은 오개념 3회 이상"
              warn={data.students.some((s) => s.alert)}
            />
          </div>

          {/* 시연 하이라이트: 다음 수업 추천 */}
          <div className="flex items-start gap-4 rounded-2xl border-2 border-indigo-500 bg-indigo-50 p-6 shadow-sm">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-2xl text-white">
              💡
            </div>
            <div>
              <div className="text-sm font-semibold text-indigo-700">다음 수업 추천</div>
              <div className="mt-1 text-2xl leading-snug font-bold text-slate-900">{data.recommendation}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-2">
              <div className="mb-2 font-semibold">단계별 막힘 히트맵</div>
              <Heatmap rows={data.heatmap} isAll={isAll} selectedId={selectedId} onSelect={toggleStudent} />
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="mb-3 font-semibold">오개념 TOP 5</div>
              {data.misconceptions.length === 0 ? (
                <div className="text-sm text-slate-400">감지된 오개념이 없어요.</div>
              ) : (
                <ol className="space-y-3 text-sm">
                  {data.misconceptions.slice(0, 5).map((m, i) => (
                    <li key={m.code}>
                      <div className="flex justify-between">
                        <span>
                          {i + 1}. {m.label}
                        </span>
                        <b className={i === 0 ? 'text-red-600' : ''}>{m.count}명</b>
                      </div>
                      <div className="mt-1 h-1.5 rounded bg-slate-100">
                        <div
                          className={`h-1.5 rounded ${i === 0 ? 'bg-red-500' : 'bg-indigo-500'}`}
                          style={{ width: `${(m.count / maxMis) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <TrendChart trend={data.trend} />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-2">
              <div className="mb-2 flex items-baseline justify-between">
                <div className="font-semibold">학생 목록</div>
                <div className="text-xs text-slate-400">관심 필요 학생이 위에 고정돼요 · 클릭하면 상세</div>
              </div>
              {students.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-400">학생 기록이 없어요.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-slate-500">
                    <tr>
                      <th className="py-1">ID</th>
                      <th>학습률</th>
                      <th>상태</th>
                      <th>자립도</th>
                      <th>설명</th>
                      <th>주요 오개념</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <StudentRow
                        key={s.id}
                        s={s}
                        open={selectedId === s.id}
                        onClick={() => toggleStudent(s.id)}
                        data={data}
                      />
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {showAssign && <AssignPanel onClose={() => setShowAssign(false)} defaultClassId={isAll ? '3' : tab} />}
    </div>
  )
}

function StudentRow({ s, open, onClick, data }: { s: Student; open: boolean; onClick: () => void; data: Dashboard }) {
  const badge = s.alert
    ? 'bg-red-600 text-white'
    : s.understood
      ? 'bg-emerald-100 text-emerald-700'
      : 'bg-rose-100 text-rose-700'
  return (
    <>
      <tr
        onClick={onClick}
        className={`cursor-pointer border-t border-slate-100 hover:bg-slate-50 ${s.alert ? 'bg-rose-50 hover:bg-rose-100' : ''} ${
          open ? 'bg-indigo-50' : ''
        }`}
      >
        <td className="py-2 font-medium">
          {s.alert && <span className="text-red-600">⚠ </span>}
          {s.id}
        </td>
        <td className={s.learning_rate < 50 ? 'text-red-600' : s.learning_rate >= 60 ? 'text-emerald-600' : ''}>
          {s.learning_rate}%
        </td>
        <td>
          <span className={`rounded px-1.5 py-0.5 text-xs ${badge}`}>
            {s.alert ? '관심 필요' : s.understood ? '이해' : '미이해'}
          </span>
        </td>
        <td>{s.independence}</td>
        <td>{s.avg_score}</td>
        <td className="text-xs text-slate-600">
          {s.top_misconception ? MISCONCEPTION_LABELS[s.top_misconception] : '-'}
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={6} className="pb-3">
            <StudentDetail student={s} data={data} />
          </td>
        </tr>
      )}
    </>
  )
}
