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
import { getSession } from '../auth.ts'

const MAX_HINT = 3
const HINT_PENALTY = 20 // 백엔드 차감값과 같아야 함

interface Msg {
  role: 'student' | 'ai'
  text: string
}

export default function StudentPage() {
  // 학생 번호는 session(sessionStorage)에서만 읽는다. 학생이 아니면 라우트의 RequireRole이 먼저 막는다.
  const [session] = useState(getSession)
  const studentId = session?.role === 'student' ? session.studentId : ''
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
    if (!current || !input.trim() || loading) return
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
            classId={classId}
            problems={problems}
            currentId={current?.id}
            onSelect={selectProblem}
            loadFailed={problemsFailed}
        />

        <main className="flex min-w-0 flex-1 flex-col bg-[#eef0f7]">
          {!current ? (
              <div className="m-auto text-slate-400">왼쪽에서 문제를 골라 주세요.</div>
          ) : (
              <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col px-6 pt-5">
                <TopBar
                    title={current.title}
                    question={current.question}
                    hintLevel={hintLevel}
                    independence={state?.independence ?? 100}
                />
                {error && <ErrorNotice message={error} onClose={() => setError(null)} />}

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-5">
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
                        <div className="animate-pulse rounded-2xl bg-white px-4 py-2.5 text-sm text-slate-400 shadow-sm">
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

                <div className="mb-5 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
                  <HintButton
                      onClick={askHint}
                      disabled={loading || hintExhausted || showExplain}
                      penalty={HINT_PENALTY}
                      remaining={MAX_HINT - hintLevel}
                      exhausted={hintExhausted}
                  />
                  <input
                      className="min-w-0 flex-1 rounded-lg bg-slate-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-60"
                      placeholder="풀이나 질문을 입력하세요"
                      value={input}
                      disabled={loading}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && send()}
                  />
                  <button
                      onClick={send}
                      disabled={loading || !input.trim()}
                      className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
                  >
                    보내기
                  </button>
                </div>
              </div>
          )}
        </main>
      </div>
  )
}