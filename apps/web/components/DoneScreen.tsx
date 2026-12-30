import { useEffect } from 'react'

export type Done = { title: string; text?: string; button: string; onNext: () => void }

export function DoneScreen({ done, onRetry }: { done: Done; onRetry: () => void }) {
  // 주소창과 상태 표시줄도 같은 빨강으로 이어지게 한다.
  useEffect(() => {
    const bar = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
    if (!bar) return
    const before = bar.content
    bar.content = '#d6311b'
    return () => {
      bar.content = before
    }
  }, [])

  return (
    <section className="done">
      <h2>{done.title}</h2>
      {done.text && <p>{done.text}</p>}
      <button className="txt" onClick={onRetry}>
        한 번 더
      </button>
      <button className="cta" onClick={done.onNext}>
        {done.button}
      </button>
    </section>
  )
}
