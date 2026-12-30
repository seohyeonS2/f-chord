import {
  F_CHORD,
  HOLD_SECONDS,
  chordNotes,
  holdSecondsLeft,
  isPressing,
  neckOf,
  neckShiftMm,
  nextHoldStart,
  pressedList,
  type ChordMode,
  type PlayableGuitar,
  type Point,
} from '@f-chord/core'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { hush, strum, wakeSound } from '../lib/sound'
import { Fretboard } from './Fretboard'

type Props = {
  guitar: PlayableGuitar
  mode: ChordMode
  pxPerMm: number
  onHeld: () => void
  onTooFar: () => void
  onRefit: () => void
  onHome: () => void
}

export function PlayScreen(props: Props) {
  const { guitar, mode, pxPerMm, onHeld, onTooFar, onRefit, onHome } = props
  const chord = F_CHORD[mode]
  const neck = neckOf(guitar)

  const board = useRef<HTMLDivElement>(null)
  const fingers = useRef(new Map<number, Point>())
  const pins = useRef(new Set<number>())
  const holdStart = useRef<number | null>(null)
  const [pressed, setPressed] = useState(() => chord.presses.map(() => false))
  const [secondsLeft, setSecondsLeft] = useState(HOLD_SECONDS)
  const [visiblePx, setVisiblePx] = useState(() => innerHeight)
  const allPressed = pressed.every(Boolean)
  const shiftPx = neckShiftMm(neck, chord, visiblePx / pxPerMm) * pxPerMm

  // 주소창이 접히고 펴지면 보이는 높이가 바뀐다. 누르는 중에는 지판이 움직이지 않게 뗀 뒤에 맞춘다.
  const fitHeight = () => {
    if (fingers.current.size === 0 && pins.current.size === 0) setVisiblePx(innerHeight)
  }
  useEffect(() => {
    addEventListener('resize', fitHeight)
    return () => removeEventListener('resize', fitHeight)
  }, [])

  const update = () => {
    const next = pressedList(neck, chord, fingers.current.values(), pins.current)
    holdStart.current = nextHoldStart(holdStart.current, next, performance.now())
    setPressed((prev) => (prev.join() === next.join() ? prev : next))
  }

  const pointAt = (event: PointerEvent): Point => {
    const box = board.current!.querySelector('svg')!.getBoundingClientRect()
    return {
      x: ((event.clientX - box.left) / box.width) * neck.width,
      y: ((event.clientY - box.top) / box.height) * (neck.length + neck.top) - neck.top,
    }
  }
  const press = (event: PointerEvent<SVGSVGElement>) => {
    event.preventDefault()
    wakeSound()
    const point = pointAt(event)
    if (event.pointerType === 'mouse') {
      const target = chord.presses.findIndex((p) => isPressing(neck, p, point))
      if (target >= 0 && !pins.current.delete(target)) pins.current.add(target)
    } else {
      event.currentTarget.setPointerCapture(event.pointerId)
      fingers.current.set(event.pointerId, point)
    }
    update()
  }
  const slide = (event: PointerEvent) => {
    if (!fingers.current.has(event.pointerId)) return
    fingers.current.set(event.pointerId, pointAt(event))
    update()
  }
  const lift = (event: PointerEvent) => {
    if (!fingers.current.delete(event.pointerId)) return
    update()
    fitHeight()
  }

  // 손가락이 거의 같이 닿으면 한 번만 울리게 조금 기다린다.
  useEffect(() => {
    if (!pressed.some(Boolean)) return hush()
    const timer = setTimeout(
      () => {
        strum(chordNotes(chord, pressed))
        shake(board.current!)
      },
      allPressed ? 60 : 260,
    )
    return () => clearTimeout(timer)
  }, [chord, pressed, allPressed])

  useEffect(() => {
    if (!allPressed) return setSecondsLeft(HOLD_SECONDS)
    let frame = requestAnimationFrame(function tick() {
      const left = holdSecondsLeft(holdStart.current, performance.now())
      setSecondsLeft(left)
      if (left === 0) onHeld()
      else frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
    // onHeld는 그릴 때마다 새로 만들어지지만 하는 일은 같다.
  }, [allPressed])

  // iOS는 touch-action만으로는 화면 끌림과 길게 누르기 메뉴를 다 막지 못한다.
  useEffect(() => {
    const element = board.current!
    const stop = (event: Event) => event.preventDefault()
    element.addEventListener('touchstart', stop, { passive: false })
    element.addEventListener('contextmenu', stop)
    return () => {
      element.removeEventListener('touchstart', stop)
      element.removeEventListener('contextmenu', stop)
    }
  }, [])

  return (
    <section className="play">
      <div className="side">
        <h2>F</h2>
        <div className="sec">{allPressed ? secondsLeft.toFixed(1) : `${HOLD_SECONDS}초`}</div>
        <div className="bot">
          <button className="txt" onClick={onTooFar}>
            안 닿아요
          </button>
          <button className="txt" onClick={onRefit}>
            크기
          </button>
          <button className="txt" onClick={onHome}>
            다른 기타
          </button>
        </div>
      </div>
      <div ref={board} style={{ marginTop: -shiftPx }}>
        <Fretboard
          neck={neck}
          chord={chord}
          pressed={pressed}
          pxPerMm={pxPerMm}
          onPointerDown={press}
          onPointerMove={slide}
          onPointerUp={lift}
          onPointerCancel={lift}
        />
      </div>
    </section>
  )
}

/** 줄 떨림 애니메이션을 처음부터 다시 튼다. */
function shake(element: HTMLElement) {
  element.classList.remove('ringing')
  void element.offsetWidth
  element.classList.add('ringing')
}
