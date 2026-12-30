import { expect, test } from 'vitest'
import { fretDistanceMm } from '../src/index.ts'

test('12번 프렛은 줄 길이의 절반이다', () => {
  expect(fretDistanceMm(648, 0)).toBe(0)
  expect(fretDistanceMm(648, 12)).toBe(324)
})

test('3번 프렛까지의 거리', () => {
  expect(fretDistanceMm(648, 3)).toBeCloseTo(103.099, 3)
  expect(fretDistanceMm(578, 3)).toBeCloseTo(91.962, 3)
})
