import { expect, test } from 'vitest'
import {
  F_CHORD,
  chordNotes,
  fretDistanceMm,
  holdSecondsLeft,
  isPressing,
  neckOf,
  neckShiftMm,
  nextHoldStart,
  pressPlace,
  pressedList,
  type Press,
} from '../src/index.ts'

const neck = neckOf({ nutMm: 43, scaleMm: 648 })
const center = (press: Press) => {
  const { x1, x2, y } = pressPlace(neck, press)
  return { x: (x1 + x2) / 2, y }
}

test.each(['easy', 'full'] as const)('%s F: 표시 한가운데를 다 누르면 모두 눌림', (mode) => {
  const chord = F_CHORD[mode]
  const points = chord.presses.map(center)
  expect(pressedList(neck, chord, points, new Set())).toEqual(chord.presses.map(() => true))
  expect(pressedList(neck, chord, points.slice(1), new Set())[0]).toBe(false)
})

test('마우스로 눌러 둔 자리와 손가락을 함께 센다', () => {
  const { presses } = F_CHORD.easy
  const pressed = pressedList(neck, F_CHORD.easy, [center(presses[1]!)], new Set([0]))
  expect(pressed).toEqual([true, true, false])
})

test('프렛을 넘어가거나 옆 줄이면 누른 것이 아니다', () => {
  const press = F_CHORD.easy.presses[1]!
  const { x, y } = center(press)
  expect(isPressing(neck, press, { x, y: fretDistanceMm(648, 2) - 0.1 })).toBe(true)
  expect(isPressing(neck, press, { x, y: fretDistanceMm(648, 2) })).toBe(false)
  expect(isPressing(neck, press, { x, y: fretDistanceMm(648, 1) - 0.1 })).toBe(false)
  expect(isPressing(neck, press, { x: x + 7, y })).toBe(false)
})

test('하나라도 떼면 3초가 다시 시작된다', () => {
  const all = [true, true, true]
  let start = nextHoldStart(null, all, 1000)
  start = nextHoldStart(start, all, 3500)
  expect(holdSecondsLeft(start, 3500)).toBe(0.5)

  start = nextHoldStart(start, [true, false, true], 3600)
  expect(holdSecondsLeft(start, 3600)).toBe(3)

  start = nextHoldStart(start, all, 3700)
  expect(holdSecondsLeft(start, 4700)).toBe(2)
  expect(holdSecondsLeft(start, 6700)).toBe(0)
})

test('다 누르면 F 화음이 난다', () => {
  expect(chordNotes(F_CHORD.full, [true, true, true, true])).toEqual([41, 48, 53, 57, 60, 65])
  expect(chordNotes(F_CHORD.easy, [true, true, true])).toEqual([53, 57, 60, 65])
  expect(chordNotes(F_CHORD.easy, [false, false, false])).toEqual([50, 55, 59, 64])
})

test('짧은 화면에서만 마지막 동그라미가 보일 만큼 지판을 민다', () => {
  for (const chord of Object.values(F_CHORD)) {
    expect(neckShiftMm(neck, chord, 140)).toBe(0)
    const shift = neckShiftMm(neck, chord, 86)
    const last = Math.max(...chord.presses.map((press) => pressPlace(neck, press).y))
    const first = Math.min(...chord.presses.map((press) => pressPlace(neck, press).y))
    expect(neck.top + last + 5 - shift).toBeLessThan(86)
    expect(neck.top + first - 5 - shift).toBeGreaterThan(0)
    // 아무리 짧아도 첫 동그라미는 남긴다.
    expect(neck.top + first - 5 - neckShiftMm(neck, chord, 40)).toBeGreaterThan(0)
  }
})
