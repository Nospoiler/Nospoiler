interface Props {
  message: string
  onClose: () => void
}

export default function ErrorNotice({ message, onClose }: Props) {
  return (
    <div role="alert" className="flex items-center justify-between border-b border-red-200 bg-red-50 px-6 py-2 text-sm text-red-700">
      <span>{message}</span>
      <button onClick={onClose} className="ml-4 text-xs underline">
        닫기
      </button>
    </div>
  )
}
