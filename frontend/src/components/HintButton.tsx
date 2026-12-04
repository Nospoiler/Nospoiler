interface Props {
  onClick: () => void
  disabled: boolean
  penalty: number
  exhausted: boolean
}

export default function HintButton({ onClick, disabled, penalty, exhausted }: Props) {
  return (
    <div className="flex flex-col items-start">
      <button
        onClick={onClick}
        disabled={disabled}
        className="rounded border border-amber-400 px-3 py-2 text-sm text-amber-700 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        힌트 더 보기
      </button>
      <span className="mt-0.5 text-[11px] text-amber-700">
        {exhausted ? '힌트를 모두 사용했어요' : `누를 때마다 자립도 -${penalty}점`}
      </span>
    </div>
  )
}
