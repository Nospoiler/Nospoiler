// 첫 화면: 역할 선택 (학생 / 교사)
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TEACHER_CODE, setSession } from '../auth'

export default function HomePage() {
  const navigate = useNavigate()
  const [classNo, setClassNo] = useState('3')
  const [number, setNumber] = useState('7')
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState(false)

  const startStudent = () => {
    setSession({ role: 'student', studentId: `1-${classNo}-${number.padStart(2, '0')}` })
    navigate('/student')
  }

  const startTeacher = () => {
    if (code.trim() !== TEACHER_CODE) {
      setCodeError(true)
      return
    }
    setSession({ role: 'teacher' })
    navigate('/teacher')
  }

  return (
    <div className="flex min-h-[calc(100vh-57px)] flex-col items-center justify-center gap-10 p-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold">정답 대신, 생각하는 길을 알려주는 AI 튜터</h2>
        <p className="mt-2 text-slate-500">중학교 1학년 일차방정식 · 학생은 스스로 풀고, 선생님은 막힌 곳을 한눈에</p>
      </div>

      <div className="grid w-full max-w-3xl gap-6 md:grid-cols-2">
        {/* 학생 */}
        <div className="flex flex-col gap-4 rounded-2xl border bg-white p-6 shadow-sm">
          <div>
            <div className="text-3xl">🧑‍🎓</div>
            <h3 className="mt-2 text-xl font-bold">학생으로 시작</h3>
            <p className="text-sm text-slate-500">선생님이 낸 문제를 AI와 함께 풀어요</p>
          </div>
          <div className="flex gap-2">
            <label className="flex-1 text-xs text-slate-500">
              반
              <select
                className="mt-1 block w-full rounded border px-2 py-2 text-sm text-slate-900"
                value={classNo}
                onChange={(e) => setClassNo(e.target.value)}
              >
                {[1, 2, 3, 4, 5].map((c) => (
                  <option key={c} value={c}>1학년 {c}반</option>
                ))}
              </select>
            </label>
            <label className="flex-1 text-xs text-slate-500">
              번호
              <select
                className="mt-1 block w-full rounded border px-2 py-2 text-sm text-slate-900"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
              >
                {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}번</option>
                ))}
              </select>
            </label>
          </div>
          <button onClick={startStudent} className="mt-auto rounded-lg bg-indigo-600 py-2.5 font-semibold text-white">
            문제 풀러 가기
          </button>
        </div>

        {/* 교사 */}
        <div className="flex flex-col gap-4 rounded-2xl border bg-white p-6 shadow-sm">
          <div>
            <div className="text-3xl">🧑‍🏫</div>
            <h3 className="mt-2 text-xl font-bold">선생님으로 시작</h3>
            <p className="text-sm text-slate-500">문제를 출제하고 반별 학습 현황을 확인해요</p>
          </div>
          <label className="text-xs text-slate-500">
            교사 코드
            <input
              type="password"
              className={`mt-1 block w-full rounded border px-3 py-2 text-sm text-slate-900 ${codeError ? 'border-rose-400' : ''}`}
              placeholder="교사 코드를 입력하세요"
              value={code}
              onChange={(e) => {
                setCode(e.target.value)
                setCodeError(false)
              }}
              onKeyDown={(e) => e.key === 'Enter' && startTeacher()}
            />
          </label>
          {codeError && <div className="-mt-2 text-xs text-rose-600">교사 코드가 맞지 않아요.</div>}
          <button onClick={startTeacher} className="mt-auto rounded-lg bg-slate-800 py-2.5 font-semibold text-white">
            대시보드로 가기
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-400">학생은 번호로만 구분하고 실명은 저장하지 않아요.</p>
    </div>
  )
}
