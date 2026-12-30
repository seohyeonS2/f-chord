import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { CARD_WIDTH_MM } from '../lib/screen-scale'

const MIN_PX = 220
const MARGIN_PX = 8

type Props = { pxPerMm: number; onFit: (pxPerMm: number) => void; onSkip: () => void }

export function FitScreen({ pxPerMm, onFit, onSkip }: Props) {
  const bed = useRef<HTMLDivElement>(null)
  const [bedWidth, setBedWidth] = useState(390)
  const [wanted, setWanted] = useState(pxPerMm * CARD_WIDTH_MM)
  // 잡은 지점과 선의 차이를 지켜서, 누르는 순간 선이 튀지 않게 한다.
  const grab = useRef<number | null>(null)

  useLayoutEffect(() => {
    const measure = () => setBedWidth(bed.current!.clientWidth)
    measure()
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [])

  const max = bedWidth - MARGIN_PX
  const clamp = (px: number) => Math.max(MIN_PX, Math.min(max, px))
  const cardPx = clamp(wanted)
  const left = (bedWidth - cardPx) / 2

  /** 카드는 가운데 있으므로 가운데에서 떨어진 거리의 두 배가 너비다. */
  const widthAt = (event: PointerEvent) => {
    const box = bed.current!.getBoundingClientRect()
    return Math.abs(event.clientX - box.left - bedWidth / 2) * 2
  }
  const startDrag = (event: PointerEvent) => {
    bed.current!.setPointerCapture(event.pointerId)
    grab.current = widthAt(event) - cardPx
  }
  const drag = (event: PointerEvent) => {
    if (grab.current !== null) setWanted(clamp(widthAt(event) - grab.current))
  }
  const endDrag = () => {
    grab.current = null
  }
  const nudge = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    setWanted(clamp(cardPx + step))
  }

  return (
    <section className="fit">
      <h2>
        카드를 세로로 대고
        <br />
        선을 맞추세요
      </h2>
      <p>교통카드도 돼요. 크기만 재요.</p>
      <div
        className="bed"
        ref={bed}
        onPointerDown={startDrag}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="card" style={{ left, width: cardPx }}>
          <svg viewBox="0 0 30 46" fill="none" stroke="#141212" strokeWidth="3" aria-hidden="true">
            <path d="M15 3V43M4 14L15 3L26 14M4 32L15 43L26 32" />
          </svg>
        </div>
        <div className="edge" style={{ left }} />
        <button
          className="edge"
          style={{ left: left + cardPx }}
          role="slider"
          aria-label="카드 너비"
          aria-valuemin={MIN_PX}
          aria-valuemax={max}
          aria-valuenow={Math.round(cardPx)}
          onKeyDown={nudge}
        />
      </div>
      <button className="txt" onClick={onSkip}>
        카드가 없어요
      </button>
      <button className="cta" onClick={() => onFit(cardPx / CARD_WIDTH_MM)}>
        맞췄어요
      </button>
    </section>
  )
}
