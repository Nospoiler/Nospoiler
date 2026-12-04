// 학생 채팅 화면 (CLAUDE.md 10장). 담당: 프론트 A
// 뼈대: 레이아웃 + API 연결까지. 컴포넌트 분리·디자인은 여기서부터 다듬는다.
import { useEffect, useState } from 'react'
import { api } from '../api'
import type { ChatResponse, ExplainResponse, Problem } from '../types'

// 학생 ID 형식 1-{반}-{번호:02d}
const STUDENT_IDS = [1, 2, 3, 4, 5].flatMap((c) =>
  [1, 2, 3, 7].map((n) => `1-${c}-${String(n).padStart(2, '0')}`),
)

interface Msg {
  role: 'student' | 'ai'
  text: string
}

export default function StudentPage() {
  const [studentId, setStudentId] = useState('1-3-07')
  const classId = studentId.split('-')[1]
  const [problems, setProblems] = useState<Problem[]>([])
  const [current, setCurrent] = useState<Problem | null>(null)
  const [sessionId, setSessionId] = useState('')
  const [messages, setMessages] = useState<Msg[]>([])
  const [state, setState] = useState<ChatResponse | null>(null)
  const [input, setInput] = useState('')
  const [explanation, setExplanation] = useState('')
  const [result, setResult] = useState<ExplainResponse | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.getProblems(classId).then(setProblems).catch(() => setProblems([]))
  }, [classId])

  const selectProblem = (p: Problem) => {
    api.resetMock()
    setCurrent(p)
    setSessionId(`${studentId}-${p.id}-${Date.now()}`)
    setMessages([])
    setState(null)
    setResult(null)
    setExplanation('')
  }

  const applyResponse = (r: ChatResponse) => {
    setState(r)
    setMessages((m) => [...m, { role: 'ai', text: r.reply }])
  }

  const send = async () => {
    if (!current || !input.trim() || loading) return
    const text = input.trim()
    setInput('')
    setMessages((m) => [...m, { role: 'student', text }])
    setLoading(true)
    try {
      applyResponse(await api.chat({ session_id: sessionId, student_id: studentId, problem_id: current.id, message: text }))
    } catch {
      setMessages((m) => [...m, { role: 'ai', text: '잠시 연결이 불안정해요. 다시 한 번 보내 줄래요?' }])
    } finally {
      setLoading(false)
    }
  }

  const askHint = async () => {
    if (!sessionId || loading) return
    setLoading(true)
    try {
      applyResponse(await api.hint(sessionId))
    } finally {
      setLoading(false)
    }
  }

  const submitExplain = async () => {
    if (!explanation.trim() || loading) return
    setLoading(true)
    try {
      setResult(await api.explain(sessionId, explanation.trim()))
    } finally {
      setLoading(false)
    }
  }

  const hintLevel = state?.hint_level ?? 0
  const showExplain = state?.stage === 'explain' || state?.solved

  return (
    <div className="flex h-[calc(100vh-57px)]">
      {/* 왼쪽: 문제 목록 */}
      <aside className="w-64 shrink-0 overflow-y-auto border-r bg-white p-4">
        <label className="mb-3 block text-xs text-slate-500">
          학생 ID
          <select
            className="mt-1 block w-full rounded border px-2 py-1 text-sm text-slate-900"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          >
            {STUDENT_IDS.map((id) => (
              <option key={id}>{id}</option>
            ))}
          </select>
        </label>
        <h2 className="mb-2 text-sm font-semibold">{classId}반 오늘의 문제</h2>
        <ul className="space-y-2">
          {problems.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => selectProblem(p)}
                className={`w-full rounded border px-3 py-2 text-left text-sm ${current?.id === p.id ? 'border-indigo-500 bg-indigo-50' : 'hover:bg-slate-50'}`}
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

      {/* 가운데: 채팅 */}
      <main className="flex flex-1 flex-col">
        {!current ? (
          <div className="m-auto text-slate-400">왼쪽에서 문제를 골라 주세요.</div>
        ) : (
          <>
            {/* 상단: 현재 문제, 힌트 게이지, 자립도 */}
            <div className="flex items-center gap-6 border-b bg-white px-6 py-3">
              <div className="text-xl font-bold">{current.question}</div>
              <div className="flex items-center gap-1 text-xs text-slate-500">
                힌트
                {[1, 2, 3].map((lv) => (
                  <span key={lv} className={`h-3 w-8 rounded ${lv <= hintLevel ? 'bg-amber-400' : 'bg-slate-200'}`} />
                ))}
                <span className="ml-1">{hintLevel}/3</span>
              </div>
              <div className="ml-auto text-sm">
                자립도 <b className="text-lg text-indigo-600">{state?.independence ?? 100}</b>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-6">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'student' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm ${m.role === 'student' ? 'bg-indigo-600 text-white' : 'border bg-white'}`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && <div className="text-sm text-slate-400">생각하는 중…</div>}

              {showExplain && (
                <div className="rounded-xl border-2 border-indigo-200 bg-white p-4">
                  <div className="mb-2 font-semibold">내 말로 설명하기</div>
                  <textarea
                    className="h-24 w-full rounded border p-2 text-sm"
                    placeholder="왜 그렇게 풀었는지 단계별로 설명해 보세요."
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                  />
                  <button onClick={submitExplain} className="mt-2 rounded bg-indigo-600 px-4 py-1.5 text-sm text-white">
                    제출
                  </button>
                  {result && (
                    <div className="mt-3 rounded-lg bg-indigo-50 p-3">
                      <div className="text-2xl font-bold text-indigo-700">{result.score}점</div>
                      <div className="text-sm">{result.feedback}</div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-t bg-white p-4">
              <button
                onClick={askHint}
                disabled={hintLevel >= 3}
                title="힌트를 보면 자립도가 깎여요"
                className="rounded border border-amber-400 px-3 py-2 text-sm text-amber-700 disabled:opacity-40"
              >
                힌트 더 보기 <span className="text-xs">(자립도 -20)</span>
              </button>
              <input
                className="flex-1 rounded border px-3 py-2 text-sm"
                placeholder="풀이나 질문을 입력하세요"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && send()}
              />
              <button onClick={send} className="rounded bg-indigo-600 px-4 py-2 text-sm text-white">
                보내기
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
