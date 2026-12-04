interface Props {
  level: number
  max?: number
}

export default function HintGauge({ level, max = 3 }: Props) {
  return (
    <div className="flex items-center gap-1 text-xs text-slate-500" aria-label={`힌트 ${level}/${max} 사용`}>
      힌트
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`h-3 w-8 rounded ${i < level ? 'bg-amber-400' : 'bg-slate-200'}`} />
      ))}
      <span className="ml-1">
        {level}/{max}
      </span>
    </div>
  )
}
