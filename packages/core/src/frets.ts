/** 너트에서 n번 프렛까지의 거리(mm). scaleMm은 줄 길이. */
export function fretDistanceMm(scaleMm: number, fret: number): number {
  return scaleMm * (1 - 2 ** (-fret / 12))
}
