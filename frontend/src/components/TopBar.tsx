import HintGauge from './HintGauge'

interface Props {
    title: string
    question: string
    hintLevel: number
    independence: number
}

export default function TopBar({ title, question, hintLevel, independence }: Props) {
    return (
        <div className="flex items-center rounded-2xl bg-white px-6 py-4 shadow-sm">
            <div className="min-w-0">
                <div className="text-xs text-slate-500">{title}</div>
                <div className="truncate text-2xl font-bold text-slate-900">{question}</div>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-6 pl-4">
                <HintGauge level={hintLevel} />
                <div className="h-10 w-px bg-slate-200" />
                <div className="text-center">
                    <div className="text-xs text-slate-500">자립도</div>
                    <div className="text-4xl font-bold leading-none text-indigo-600">{independence}</div>
                </div>
            </div>
        </div>
    )
}