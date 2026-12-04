import type { ExplainResponse } from '../types'

export default function ScoreCard({ result }: { result: ExplainResponse }) {
  const score = result?.score ?? 0
  return (
    <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-5 text-center">
      <div className="text-xs font-medium text-indigo-500">설명 채점 결과</div>
      <div className="my-1 text-5xl font-extrabold text-indigo-700">
        {score}
        <span className="ml-1 text-2xl font-bold">점</span>
      </div>
      <p className="mx-auto mt-2 max-w-md whitespace-pre-wrap text-left text-sm text-slate-700">
        {result?.feedback || '피드백을 불러오지 못했어요.'}
      </p>
    </div>
  )
}
