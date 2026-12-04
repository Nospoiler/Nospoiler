import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface Props {
    children: ReactNode
    onReset?: () => void
}
interface State {
    error: Error | null
}

// 렌더링 중 오류가 나도 흰 화면 대신 안내를 보여준다.
export default class ErrorBoundary extends Component<Props, State> {
    state: State = { error: null }

    static getDerivedStateFromError(error: Error): State {
        return { error }
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error(error, info.componentStack)
    }

    reset = () => {
        this.setState({ error: null })
        this.props.onReset?.()
    }

    render() {
        if (!this.state.error) return this.props.children
        return (
            <div className="mx-auto mt-16 max-w-md rounded-2xl bg-white p-6 text-center shadow-sm">
                <div className="text-lg font-bold text-slate-900">화면을 불러오지 못했어요</div>
                <p className="mt-1 text-sm text-slate-500">처음 화면으로 돌아가서 다시 시도해 주세요.</p>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-left text-xs text-red-600">
          {this.state.error.message}
        </pre>
                <button onClick={this.reset} className="mt-4 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white">
                    처음으로
                </button>
            </div>
        )
    }
}