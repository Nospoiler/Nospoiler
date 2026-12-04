// 4주 자립도 추이 라인 차트 (Recharts). 담당: 프론트 B
import { CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Dashboard } from '../types'

export default function TrendChart({ trend: rawTrend }: { trend: Dashboard['trend'] }) {
  // 백엔드는 소수 둘째 자리까지 주므로 화면에는 정수로 보여준다
  const trend = rawTrend.map((t) => ({ ...t, avg_independence: Math.round(t.avg_independence) }))
  if (trend.length === 0) {
    return <div className="py-8 text-center text-sm text-slate-400">추이 데이터가 없어요.</div>
  }
  const first = trend[0].avg_independence
  const last = trend[trend.length - 1].avg_independence
  const diff = last - first

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <div className="font-semibold">자립도 추이 ({trend.length}주)</div>
        <div className={`text-sm font-semibold ${diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
          {first} → {last} {diff >= 0 ? '▲' : '▼'}
        </div>
      </div>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trend} margin={{ top: 20, right: 16, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
            <Tooltip formatter={(v) => [`${v}`, '평균 자립도']} />
            <Line
              type="monotone"
              dataKey="avg_independence"
              stroke="#4f46e5"
              strokeWidth={3}
              dot={{ r: 4, fill: '#fff', stroke: '#4f46e5', strokeWidth: 2 }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            >
              <LabelList dataKey="avg_independence" position="top" fontSize={11} fill="#4f46e5" />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
