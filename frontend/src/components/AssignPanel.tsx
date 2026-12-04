// 문제 출제 패널: 문제 은행에서 골라 반에 출제 / 새 문제 직접 추가. 담당: 프론트 B
import { useEffect, useState } from 'react'
import { api } from '../api'
import { STEPS, type FullProblem, type SolutionStep } from '../types'

export default function AssignPanel({ onClose, defaultClassId = '3' }: { onClose: () => void; defaultClassId?: string }) {
  const [bank, setBank] = useState<FullProblem[]>([])
  const [classId, setClassId] = useState(defaultClassId)
  const [selected, setSelected] = useState<string[]>([])
  const [msg, setMsg] = useState('')

  // 새 문제 폼
  const [adding, setAdding] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [difficulty, setDifficulty] = useState(1)
  const [steps, setSteps] = useState<SolutionStep[]>(STEPS.map((step) => ({ step, work: '' })))

  const loadBank = () => api.getBank().then(setBank).catch(() => setMsg('문제 은행을 불러오지 못했어요.'))
  useEffect(() => {
    loadBank()
  }, [])

  const toggle = (id: string) =>
      setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const assign = async () => {
    if (!selected.length) return setMsg('출제할 문제를 골라 주세요.')
    try {
      await api.assign(classId, selected)
      setMsg(`${classId}반에 ${selected.length}문제를 출제했어요.`)
    } catch {
      setMsg('출제에 실패했어요. 다시 시도해 주세요.')
    }
  }

  const addProblem = async () => {
    const filled = steps.filter((s) => s.work.trim())
    if (!question.trim() || !answer.trim() || !filled.length) return setMsg('문제, 정답, 풀이 단계를 입력해 주세요.')
    try {
      const { id } = await api.addProblem({
        title: '교사 출제 문제',
        question: question.trim(),
        answer: answer.trim(),
        difficulty,
        solution_steps: filled,
        common_misconceptions: [],
      })
      setMsg(`새 문제(${id})를 추가했어요.`)
      setSelected((s) => [...s, id])
      setAdding(false)
      loadBank()
    } catch {
      setMsg('문제 추가에 실패했어요.')
    }
  }

  return (
      <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/30" onClick={onClose}>
        <div className="max-h-[85vh] w-[640px] overflow-y-auto rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
          <div className="mb-4 flex items-center">
            <h2 className="text-lg font-bold">문제 출제</h2>
            <button onClick={onClose} className="ml-auto text-slate-400">✕</button>
          </div>

          <label className="mb-3 block text-sm">
            출제할 반{' '}
            <select className="rounded border px-2 py-1" value={classId} onChange={(e) => setClassId(e.target.value)}>
              {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={String(n)}>{n}반</option>
              ))}
            </select>
          </label>

          <ul className="mb-3 space-y-1">
            {bank.map((p) => (
                <li key={p.id}>
                  <label className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-slate-50">
                    <input type="checkbox" checked={selected.includes(p.id)} onChange={() => toggle(p.id)} />
                    <span className="font-medium">{p.question}</span>
                    <span className="text-xs text-slate-500">{p.title} · 정답 {p.answer}</span>
                  </label>
                </li>
            ))}
          </ul>

          {!adding ? (
              <button onClick={() => setAdding(true)} className="mb-3 text-sm text-indigo-600">+ 새 문제 추가</button>
          ) : (
              <div className="mb-3 space-y-2 rounded-lg border p-3 text-sm">
                <div className="rounded bg-amber-50 p-2 text-xs text-amber-800">
                  AI는 이 정답과 풀이만 근거로 힌트를 줘요. 정답과 풀이를 한 번 더 확인해 주세요.
                </div>
                <input className="w-full rounded border px-2 py-1" placeholder="문제 (예: 3x - 5 = 10)" value={question} onChange={(e) => setQuestion(e.target.value)} />
                <div className="flex gap-2">
                  <input className="flex-1 rounded border px-2 py-1" placeholder="정답 (예: x = 5)" value={answer} onChange={(e) => setAnswer(e.target.value)} />
                  <select className="rounded border px-2" value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))}>
                    {[1, 2, 3].map((d) => <option key={d} value={d}>난이도 {d}</option>)}
                  </select>
                </div>
                {steps.map((s, i) => (
                    <div key={s.step} className="flex items-center gap-2">
                      <span className="w-24 shrink-0 text-xs text-slate-500">{s.step}</span>
                      <input
                          className="flex-1 rounded border px-2 py-1"
                          placeholder="해당 없으면 비워두기"
                          value={s.work}
                          onChange={(e) => setSteps((all) => all.map((x, j) => (j === i ? { ...x, work: e.target.value } : x)))}
                      />
                    </div>
                ))}
                <button onClick={addProblem} className="rounded bg-indigo-600 px-3 py-1 text-white">추가</button>
              </div>
          )}

          {msg && <div className="mb-3 text-sm text-indigo-700">{msg}</div>}
          <button onClick={assign} className="w-full rounded bg-emerald-600 py-2 text-white">선택한 문제 출제하기</button>
        </div>
      </div>
  )
}