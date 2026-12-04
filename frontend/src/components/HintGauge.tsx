interface Props {
    level: number
    max?: number
}

export default function HintGauge({ level, max = 3 }: Props) {
    return (
        <div aria-label={`힌트 ${level}/${max} 사용`}>
            <div className="mb-1.5 text-xs text-slate-500">
                사용한 힌트{' '}
                <b className="text-amber-500">
                    {level} / {max}
                </b>
            </div>
            <div className="flex gap-1.5">
                {Array.from({ length: max }, (_, i) => (
                    <span key={i} className={`h-1.5 w-10 rounded-full ${i < level ? 'bg-amber-400' : 'bg-slate-200'}`} />
                ))}
            </div>
        </div>
    )
}