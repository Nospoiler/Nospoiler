import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import StudentPage from './pages/StudentPage'
import TeacherPage from './pages/TeacherPage'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-1 rounded ${isActive ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center gap-4 border-b bg-white px-6 py-3">
        <h1 className="text-lg font-bold">Nospoiler</h1>
        <nav className="flex gap-2 text-sm">
          <NavLink to="/student" className={linkClass}>학생</NavLink>
          <NavLink to="/teacher" className={linkClass}>교사</NavLink>
        </nav>
        {import.meta.env.VITE_USE_MOCK === 'true' && (
          <span className="ml-auto rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">MOCK 모드</span>
        )}
      </header>
      <Routes>
        <Route path="/" element={<Navigate to="/student" replace />} />
        <Route path="/student" element={<StudentPage />} />
        <Route path="/teacher" element={<TeacherPage />} />
      </Routes>
    </div>
  )
}
