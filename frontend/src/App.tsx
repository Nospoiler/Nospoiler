import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { clearSession, getSession, studentLabel } from './auth'
import HomePage from './pages/HomePage'
import StudentPage from './pages/StudentPage'
import TeacherPage from './pages/TeacherPage'

/** 역할이 맞지 않으면 첫 화면으로 돌려보낸다 */
function RequireRole({ role, children }: { role: 'student' | 'teacher'; children: ReactNode }) {
  const s = getSession()
  if (!s || s.role !== role) return <Navigate to="/" replace />
  return <>{children}</>
}

function Header() {
  const navigate = useNavigate()
  useLocation() // 경로가 바뀌면 다시 그려서 현재 세션을 반영
  const s = getSession()

  const logout = () => {
    clearSession()
    navigate('/')
  }

  return (
    <header className="flex items-center gap-4 border-b bg-white px-6 py-3">
      <h1 className="text-lg font-bold text-indigo-600">Nospoiler</h1>
      {s && (
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
          {s.role === 'student' ? `🧑‍🎓 ${studentLabel(s.studentId)}` : '🧑‍🏫 선생님'}
        </span>
      )}
      <div className="ml-auto flex items-center gap-3">
        {import.meta.env.VITE_USE_MOCK === 'true' && (
          <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">MOCK 모드</span>
        )}
        {s && (
          <button onClick={logout} className="rounded border px-3 py-1 text-sm text-slate-600 hover:bg-slate-50">
            나가기
          </button>
        )}
      </div>
    </header>
  )
}

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/student"
          element={
            <RequireRole role="student">
              <StudentPage />
            </RequireRole>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireRole role="teacher">
              <TeacherPage />
            </RequireRole>
          }
        />
        <Route path="/teacher" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
