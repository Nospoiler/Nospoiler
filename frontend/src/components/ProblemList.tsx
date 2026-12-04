import type { ReactNode } from 'react'
import type { Problem } from '../types'

interface Props {
  classId: string
  problems: Problem[]
  currentId?: string
  onSelect: (p: Problem) => void
  loadFailed: boolean
  top?: ReactNode
}

export default function ProblemList({ classId, problems, currentId, onSelect, loadFailed, top }: Props) {
  return (
      <aside className="w-60 shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-5">
        {top}
        <h2 className="text-sm font-bold text-slate-900">{classId}반 오늘의 문제</h2>
        <p className="mb-3 text-xs text-slate-400">선생님이 출제한 문제예요</p>
        {loadFailed && <p className="text-xs text-red-600">문제 목록을 불러오지 못했어요. 새로고침해 주세요.</p>}
        {!loadFailed && problems.length === 0 && <p className="text-xs text-slate-400">오늘 등록된 문제가 없어요.</p>}
        <ul className="space-y-2.5">
          {problems.map((p) => {
            const active = currentId === p.id
            return (
                <li key={p.id}>
                  <button
                      onClick={() => onSelect(p)}
                      className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                          active ? 'border-indigo-500 bg-indigo-50 shadow-sm' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                  >
                    <div className="text-sm font-bold text-slate-900">{p.question}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {p.title} · {'★'.repeat(p.difficulty)}
                    </div>
                  </button>
                </li>
            )
          })}
        </ul>
      </aside>
  )
}