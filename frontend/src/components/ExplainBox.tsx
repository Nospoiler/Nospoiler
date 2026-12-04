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
    <div className="rounded-xl border-2 border-indigo-200 bg-white p-4">
      <div className="mb-1 font-semibold">🎉 정답이에요! 이제 내 말로 설명해 볼까요?</div>
      <p className="mb-2 text-xs text-slate-500">왜 그렇게 풀었는지 단계별로 적어 주세요.</p>
      <textarea
        className="h-24 w-full rounded border p-2 text-sm disabled:bg-slate-50"
        placeholder="예) 먼저 ~를 정리하고, 그다음 ~를 대입했어요."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={loading || done}
      />
      {!done && (
        <button
          onClick={onSubmit}
          disabled={loading || !value.trim()}
          className="mt-2 rounded bg-indigo-600 px-4 py-1.5 text-sm text-white disabled:opacity-40"
        >
          {loading ? '채점 중…' : '제출'}
        </button>
      )}
      {done && <ScoreCard result={result} />}
    </div>
  )
}
