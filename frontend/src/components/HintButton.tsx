interface Props {
    onClick: () => void
    disabled: boolean
    penalty: number
    remaining: number
    exhausted: boolean
}

export default function HintButton({ onClick, disabled, penalty, remaining, exhausted }: Props) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`flex shrink-0 flex-col items-start rounded-xl border px-4 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                disabled
                    ? 'cursor-not-allowed border-slate-200 bg-slate-100'
                    : 'border-amber-300 bg-amber-50 hover:bg-amber-100 active:bg-amber-200'
            }`}
        >
            <span className={`text-sm font-bold ${disabled ? 'text-slate-400' : 'text-amber-900'}`}>💡 힌트 더 보기</span>
            <span className={`text-xs ${disabled ? 'text-slate-400' : 'text-amber-700'}`}>
        {exhausted ? '힌트를 모두 사용했어요' : `자립도 -${penalty}점 · 남은 힌트 ${remaining}개`}
      </span>
        </button>
    )
}