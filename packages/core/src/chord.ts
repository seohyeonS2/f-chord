import { fretDistanceMm } from './frets.ts'

/** 손가락 하나가 누를 자리. 줄 번호는 0이 6번(굵은) 줄, 5가 1번 줄. */
export type Press = { fret: number; fromString: number; toString: number; finger: number }

/** firstString보다 굵은 줄은 치지 않는다. */
export type Chord = { firstString: number; presses: Press[] }

export type ChordMode = 'easy' | 'full'

export const F_CHORD: Record<ChordMode, Chord> = {
  easy: {
    firstString: 2,
    presses: [
      { fret: 1, fromString: 4, toString: 5, finger: 1 },
      { fret: 2, fromString: 3, toString: 3, finger: 2 },
      { fret: 3, fromString: 2, toString: 2, finger: 3 },
    ],
  },
  full: {
    firstString: 0,
    presses: [
      { fret: 1, fromString: 0, toString: 5, finger: 1 },
      { fret: 2, fromString: 3, toString: 3, finger: 2 },
      { fret: 3, fromString: 1, toString: 1, finger: 3 },
      { fret: 3, fromString: 2, toString: 2, finger: 4 },
    ],
  },
}

const OPEN_STRING_MIDI = [40, 45, 50, 55, 59, 64]

/** 지금 누른 손가락으로 줄마다 나는 음(MIDI). 굵은 줄부터. */
export function chordNotes(chord: Chord, pressed: boolean[]): number[] {
  return OPEN_STRING_MIDI.slice(chord.firstString).map((open, i) => {
    const string = chord.firstString + i
    const frets = chord.presses
      .filter((p, n) => pressed[n] && p.fromString <= string && string <= p.toString)
      .map((p) => p.fret)
    return open + Math.max(0, ...frets)
  })
}

/** 너트에서 3번 프렛 조금 아래까지의 지판. 모든 값은 mm이고 y는 너트에서 잰다. */
export type Neck = {
  nutMm: number
  scaleMm: number
  /** 그림에서 너트 위로 남기는 길이 */
  top: number
  length: number
  width: number
}

export type Point = { x: number; y: number }

const NECK_TOP_MM = 5
const BELOW_THIRD_FRET_MM = 8
const STRING_INSET_MM = 3.6
export const PRESS_RADIUS_MM = 4.6

export function neckOf(guitar: { nutMm: number; scaleMm: number }): Neck {
  const { nutMm, scaleMm } = guitar
  const length = fretDistanceMm(scaleMm, 3) + BELOW_THIRD_FRET_MM
  return { nutMm, scaleMm, top: NECK_TOP_MM, length, width: 2 * halfWidth(nutMm, length) }
}

/** 지판은 아래로 갈수록 넓어진다: 324mm에 한쪽 5.5mm */
function halfWidth(nutMm: number, y: number): number {
  return nutMm / 2 + (y / 324) * 5.5
}

export function neckHalfWidth(neck: Neck, y: number): number {
  return halfWidth(neck.nutMm, y)
}

export function stringX(neck: Neck, string: number, y: number): number {
  const spread = neckHalfWidth(neck, y) - STRING_INSET_MM
  return neck.width / 2 - spread + (string * 2 * spread) / 5
}

/** 손가락 표시가 놓이는 자리. 프렛 바로 위. */
export function pressPlace(neck: Neck, press: Press): { x1: number; x2: number; y: number } {
  const y = fretDistanceMm(neck.scaleMm, press.fret) - (press.fret === 1 ? 9 : 10)
  return { x1: stringX(neck, press.fromString, y), x2: stringX(neck, press.toString, y), y }
}

/** 엄지나 화면 끝 막대에 가리지 않게 마지막 동그라미 아래에 남기는 길이 */
const ROOM_BELOW_MM = 5

/**
 * 짧은 화면에서 지판을 위로 밀 길이(mm). 크기는 줄이지 않는다.
 * 마지막 동그라미까지 보일 만큼만 밀고, 첫 동그라미가 위로 나가게 밀지는 않는다.
 */
export function neckShiftMm(neck: Neck, chord: Chord, visibleMm: number): number {
  const places = chord.presses.map((press) => neck.top + pressPlace(neck, press).y)
  const first = Math.min(...places) - PRESS_RADIUS_MM - 1
  const last = Math.max(...places) + PRESS_RADIUS_MM + 1
  return Math.min(first, Math.max(0, last + ROOM_BELOW_MM - visibleMm))
}

/** 표시를 정확히 누르지 않아도 같은 칸, 같은 줄이면 누른 것으로 본다. */
export function isPressing(neck: Neck, press: Press, point: Point): boolean {
  return (
    point.y >= fretDistanceMm(neck.scaleMm, press.fret - 1) &&
    point.y < fretDistanceMm(neck.scaleMm, press.fret) &&
    point.x > stringX(neck, press.fromString, point.y) - PRESS_RADIUS_MM &&
    point.x < stringX(neck, press.toString, point.y) + PRESS_RADIUS_MM
  )
}

/** pins는 마우스로 눌러 둔 자리. 손가락은 동시에 여러 개지만 마우스는 하나라서 필요하다. */
export function pressedList(
  neck: Neck,
  chord: Chord,
  points: Iterable<Point>,
  pins: ReadonlySet<number>,
): boolean[] {
  const touching = [...points]
  return chord.presses.map(
    (press, i) => pins.has(i) || touching.some((point) => isPressing(neck, press, point)),
  )
}

export const HOLD_SECONDS = 3

/** 다 누른 순간의 시각. 하나라도 떼면 null이 되어 다음에는 처음부터 센다. */
export function nextHoldStart(
  startedAt: number | null,
  pressed: boolean[],
  nowMs: number,
): number | null {
  if (!pressed.every(Boolean)) return null
  return startedAt ?? nowMs
}

export function holdSecondsLeft(startedAt: number | null, nowMs: number): number {
  if (startedAt === null) return HOLD_SECONDS
  return Math.max(0, HOLD_SECONDS - (nowMs - startedAt) / 1000)
}
