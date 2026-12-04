import type { ExplainResponse } from '../types'
import ScoreCard from './ScoreCard'

interface Props {
    value: string
    onChange: (v: string) => void
    onSubmit: () => void
    loading: boolean
    result: ExplainResponse | null
}

export default function ExplainBox({ value, onChange, onSubmit, loading, result }: Props) {
    const done = !!result
    return (
        <div className="rounded-2xl border border-indigo-500 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-5 sm:flex-row">
                <div className="min-w-0 flex-1">
                    <div className="mb-3 text-sm font-bold text-indigo-600">✍️ 내 말로 설명하기</div>
                    <textarea
                        className="h-24 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-indigo-300 disabled:text-slate-700"
                        placeholder="왜 그렇게 풀었는지 단계별로 설명해 보세요."
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        disabled={loading || done}
                    />
                    {!done && (
                        <button
                            onClick={onSubmit}
                            disabled={loading || !value.trim()}
                            className="mt-3 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
                        >
                            {loading ? '채점 중…' : '제출하기'}
                        </button>
                    )}
                </div>
                {done && <ScoreCard result={result} />}
            </div>
        </div>
    )
}