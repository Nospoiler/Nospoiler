import type { ExplainResponse } from '../types'

export default function ScoreCard({ result }: { result: ExplainResponse }) {
    const score = result?.score ?? 0
    return (
        <div className="w-full shrink-0 rounded-xl bg-indigo-50 p-4 sm:w-64">
            <div className="flex items-baseline gap-1 text-indigo-600">
                <span className="text-5xl font-extrabold leading-none">{score}</span>
                <span className="text-lg font-bold">점</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                {result?.feedback || '피드백을 불러오지 못했어요.'}
            </p>
        </div>
    )
}