/** 신용카드, 교통카드의 짧은 변 */
export const CARD_WIDTH_MM = 53.98

const KEY = 'pxmm'

/** 카드로 맞추기 전의 짐작값(1mm가 몇 px인지) */
export function guessPxPerMm(): number {
  return /Android/i.test(navigator.userAgent) ? 5.6 : 6.03
}

// 사생활 보호 모드 등에서 localStorage가 막히면 저장만 안 되고 그대로 쓸 수 있게 한다.
export function savedPxPerMm(): number | null {
  try {
    return Number(localStorage.getItem(KEY)) || null
  } catch {
    return null
  }
}

export function savePxPerMm(value: number) {
  try {
    localStorage.setItem(KEY, String(value))
  } catch {}
}
