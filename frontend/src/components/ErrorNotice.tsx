interface Props {
    message: string
    onClose: () => void
}

export default function ErrorNotice({ message, onClose }: Props) {
    return (
        <div
            role="alert"
            className="mt-3 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
        >
            <span>{message}</span>
            <button onClick={onClose} className="ml-4 shrink-0 text-xs underline">
                닫기
            </button>
        </div>
    )
}