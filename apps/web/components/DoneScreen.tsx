export type Done = { title: string; text?: string; button: string; onNext: () => void }

export function DoneScreen({ done, onRetry }: { done: Done; onRetry: () => void }) {
  return (
    <section className="done">
      <h2>{done.title}</h2>
      {done.text && <p>{done.text}</p>}
      <button className="cta" onClick={done.onNext}>
        {done.button}
      </button>
      <button className="txt" onClick={onRetry}>
        한 번 더
      </button>
    </section>
  )
}
