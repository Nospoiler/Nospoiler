interface Props {
  role: 'student' | 'ai'
  text: string
}

export default function ChatBubble({ role, text }: Props) {
  const mine = role === 'student'
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[70%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm ${
          mine ? 'bg-indigo-600 text-white' : 'border bg-white'
        }`}
      >
        {text}
      </div>
    </div>
  )
}
