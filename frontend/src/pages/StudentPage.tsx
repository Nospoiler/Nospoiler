// 학생 채팅 화면 (CLAUDE.md 10장). 담당: 프론트 A
import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { ChatResponse, ExplainResponse, Problem } from '../types'
import ChatBubble from '../components/ChatBubble'
import ErrorNotice from '../components/ErrorNotice'
import ExplainBox from '../components/ExplainBox'
import HintButton from '../components/HintButton'
import ProblemList from '../components/ProblemList'
import TopBar from '../components/TopBar'

// 학생 ID 형식 1-{반}-{번호:02d}
const STUDENT_IDS = [1, 2, 3, 4, 5].flatMap((c) =>
    [1, 2, 3, 7].map((n) => `1-${c}-${String(n).padStart(2, '0')}`),
)

const MAX_HINT = 3
const HINT_PENALTY = 20 // 백엔드 차감값과 같아야 함

interface Msg {
  role: 'student' | 'ai'
  text: string
}

export default function StudentPage() {
  const [studentId, setStudentId] = useState('1-3-07')
  const classId = studentId.split('-')[1]
  const [problems, setProblems] = useState<Problem[]>([])
  const [problemsFailed, setProblemsFailed] = useState(false)
  const [current, setCurrent] = useState<Problem | null>(null)
  const [sessionId, setSessionId] = useState('')
  const [messages, setMessages] = useState<Msg[]>([])
  const [state, setState] = useState<ChatResponse | null>(null)
  const [input, setInput] = useState('')
  const [explanation, setExplanation] = useState('')
  const [result, setResult] = useState<ExplainResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 문제를 바꾼 뒤 늦게 도착한 이전 응답을 무시하기 위한 현재 세션 ID
  const sessionRef = useRef('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setProblemsFailed(false)
    api
        .getProblems(classId)
        .then(setProblems)
        .catch(() => {
          setProblems([])
          setProblemsFailed(true)
        })
  }, [classId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading, result])

  const selectProblem = (p: Problem) => {
    api.resetMock()
    const sid = `${studentId}-${p.id}-${Date.now()}`
    sessionRef.current = sid
    setCurrent(p)
    setSessionId(sid)
    setMessages([])
    setState(null)
    setResult(null)
    setExplanation('')
    setError(null)
    setLoading(false)
  }

  const applyResponse = (r: ChatResponse) => {
    setState(r)
    if (r?.reply) setMessages((m) => [...m, { role: 'ai', text: r.reply }])
  }

  const send = async () => {
    if (!current || !input.trim()) return
    else if (loading) return
    const sid = sessionId
    const text = input.trim()
    setInput('')
    setError(null)
    setMessages((m) => [...m, { role: 'student', text }])
    setLoading(true)
    try {
      const r = await api.chat({ session_id: sid, student_id: studentId, problem_id: current.id, message: text })
      if (sessionRef.current === sid) applyResponse(r)
    } catch {
      if (sessionRef.current === sid)
        setMessages((m) => [...m, { role: 'ai', text: '잠시 연결이 불안정해요. 다시 한 번 보내 줄래요?' }])
    } finally {
      if (sessionRef.current === sid) setLoading(false)
    }
  }

  const askHint = async () => {
    if (!sessionId || loading) return
    const sid = sessionId
    setError(null)
    setLoading(true)
    try {
      const r = await api.hint(sid)
      if (sessionRef.current === sid) applyResponse(r)
    } catch {
      if (sessionRef.current === sid) setError('힌트를 불러오지 못했어요. 잠시 후 다시 눌러 주세요.')
    } finally {
      if (sessionRef.current === sid) setLoading(false)
    }
  }

  const submitExplain = async () => {
    if (!explanation.trim() || loading) return
    const sid = sessionId
    setError(null)
    setLoading(true)
    try {
      const r = await api.explain(sid, explanation.trim())
      if (sessionRef.current === sid) setResult(r)
    } catch {
      if (sessionRef.current === sid) setError('채점 중 문제가 생겼어요. 작성한 설명은 그대로 있으니 다시 제출해 주세요.')
    } finally {
      if (sessionRef.current === sid) setLoading(false)
    }
  }

  const hintLevel = state?.hint_level ?? 0
  const hintExhausted = hintLevel >= MAX_HINT
  const showExplain = state?.stage === 'explain' || !!state?.solved

  return (
      <div className="flex h-[calc(100vh-57px)]">
        <ProblemList
            studentIds={STUDENT_IDS}
            studentId={studentId}
            onStudentChange={setStudentId}
            classId={classId}
            problems={problems}
            currentId={current?.id}
            onSelect={selectProblem}
            loadFailed={problemsFailed}
        />

        <main className="flex min-w-0 flex-1 flex-col">
          {!current ? (
              <div className="m-auto text-slate-400">왼쪽에서 문제를 골라 주세요.</div>
          ) : (
              <>
                <TopBar question={current.question} hintLevel={hintLevel} independence={state?.independence ?? 100} />
                {error && <ErrorNotice message={error} onClose={() => setError(null)} />}

                <div className="flex-1 space-y-3 overflow-y-auto p-6">
                  {messages.length === 0 && !loading && (
                      <p className="text-center text-sm text-slate-400">
                        풀이나 궁금한 점을 입력해 보세요. 막히면 힌트를 볼 수 있어요.
                      </p>
                  )}
                  {messages.map((m, i) => (
                      <ChatBubble key={i} role={m.role} text={m.text} />
                  ))}
                  {loading && !showExplain && (
                      <div className="flex justify-start">
                        <div className="animate-pulse rounded-2xl border bg-white px-4 py-2 text-sm text-slate-400">
                          생각하는 중…
                        </div>
                      </div>
                  )}

                  {showExplain && (
                      <ExplainBox
                          value={explanation}
                          onChange={setExplanation}
                          onSubmit={submitExplain}
                          loading={loading}
                          result={result}
                      />
                  )}
                  <div ref={bottomRef} />
                </div>

                <div className="flex items-start gap-2 border-t bg-white p-4">
                  <HintButton
                      onClick={askHint}
                      disabled={loading || hintExhausted || showExplain}
                      penalty={HINT_PENALTY}
                      exhausted={hintExhausted}
                  />
                  <input
                      className="flex-1 rounded border px-3 py-2 text-sm disabled:bg-slate-50"
                      placeholder="풀이나 질문을 입력하세요"
                      value={input}
                      disabled={loading}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && send()}
                  />
                  <button
                      onClick={send}
                      disabled={loading || !input.trim()}
                      className="rounded bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-40"
                  >
                    보내기
                  </button>
                </div>
              </>
          )}
        </main>
      </div>
  )
}