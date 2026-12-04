import HintGauge from './HintGauge'

interface Props {
  question: string
  hintLevel: number
  independence: number
}

export default function TopBar({ question, hintLevel, independence }: Props) {
  return (
    <div className="flex items-center gap-6 border-b bg-white px-6 py-3">
      <div className="text-xl font-bold">{question}</div>
      <HintGauge level={hintLevel} />
      <div className="ml-auto text-sm">
        자립도 <b className="text-lg text-indigo-600">{independence}</b>
      </div>
    </div>
  )
}
