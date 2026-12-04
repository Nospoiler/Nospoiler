// 역할 구분 (학생 / 교사). 로그인 서버 없이 탭별 sessionStorage에 저장한다.
// → 한 탭은 학생, 다른 탭은 교사로 동시에 시연 가능.
// 주의: 교사 코드는 프론트에서만 확인하는 데모용 잠금이다. 실제 보안이 아니다.

export type Session = { role: 'student'; studentId: string } | { role: 'teacher' }

const KEY = 'nospoiler-session'
export const TEACHER_CODE = import.meta.env.VITE_TEACHER_CODE || '1234'

export function getSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

export function setSession(s: Session) {
  sessionStorage.setItem(KEY, JSON.stringify(s))
}

export function clearSession() {
  sessionStorage.removeItem(KEY)
}

/** "1-3-07" → "1학년 3반 7번" */
export function studentLabel(id: string) {
  const [g, c, n] = id.split('-')
  return `${g}학년 ${c}반 ${Number(n)}번`
}
