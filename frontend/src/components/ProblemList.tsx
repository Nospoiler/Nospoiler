import type { Problem } from '../types'

// 학생 ID는 첫 화면(역할 선택)에서 정해지므로 여기서는 고르지 않는다.
interface Props {
  classId: string
  problems: Problem[]
  currentId?: string | number
  onSelect: (p: Problem) => void
  loadFailed: boolean
}

export default function ProblemList({
  classId,
  problems,
  currentId,
  onSelect,
  loadFailed,
}: Props) {
  return (
    <aside className="w-64 shrink-0 overflow-y-auto border-r bg-white p-4">
      <h2 className="mb-2 text-sm font-semibold">{classId}반 오늘의 문제</h2>
      {loadFailed && <p className="text-xs text-red-600">문제 목록을 불러오지 못했어요. 새로고침해 주세요.</p>}
      {!loadFailed && problems.length === 0 && <p className="text-xs text-slate-400">오늘 등록된 문제가 없어요.</p>}
      <ul className="space-y-2">
        {problems.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => onSelect(p)}
              className={`w-full rounded border px-3 py-2 text-left text-sm ${
                currentId === p.id ? 'border-indigo-500 bg-indigo-50' : 'hover:bg-slate-50'
              }`}
            >
              <div className="font-medium">{p.question}</div>
              <div className="text-xs text-slate-500">
                {p.title} · 난이도 {'★'.repeat(p.difficulty)}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}
