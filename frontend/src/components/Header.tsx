import { studentLabel, type Session } from '../session.ts'

interface Props {
    session: Session | null
    onExit: () => void
}

export default function Header({ session, onExit }: Props) {
    const handleExit = () => {
        if (session?.role === 'student' && !window.confirm('나가면 처음 화면으로 돌아가고, 진행 중인 대화는 사라져요. 나갈까요?')) return
        onExit()
    }

    return (
        <header className="flex h-[57px] items-center gap-3 border-b border-slate-200 bg-white px-6">
            <span className="text-lg font-extrabold text-indigo-600">Nospoiler</span>
            {session && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {session.role === 'student' ? `🧑‍🎓 ${studentLabel(session.studentId)}` : '🧑‍🏫 선생님'}
        </span>
            )}
            {session && (
                <button
                    onClick={handleExit}
                    className="ml-auto rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                    나가기
                </button>
            )}
        </header>
    )
}