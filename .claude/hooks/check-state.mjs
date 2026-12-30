// 이번 턴에 pnpm check를 돌려야 하는지 정하는 규칙. 지문은 코드 내용 전체의 해시다.

/** 문서는 화면이나 동작을 바꾸지 않으므로 지문에서 뺀다. */
export const isCode = (file) => !/\.md$/i.test(file) && !file.startsWith('docs/')

/**
 * 턴이 시작될 때의 상태. 지난 턴이 확인 없이 끊겼으면(중단, 도중에 끼어든 말) 그때의 시작점을 지킨다.
 * @typedef {{ base: string, open: boolean, failed: string | null, tries: number }} Turn
 * @param {Turn | null} previous
 * @returns {Turn}
 */
export function startTurn(previous, now) {
  if (previous?.open) return previous
  return { base: now, open: true, failed: null, tries: 0 }
}

const MAX_TRIES = 3

/**
 * 'skip' 확인할 것이 없음, 'run' 확인하기, 'give-up' 고치지 못했으니 사람에게 알리고 끝내기
 * @param {Turn | null} turn
 */
export function whatToDo(turn, now, passed, stopHookActive) {
  if (now === passed || now === turn?.base) return 'skip'
  if (stopHookActive && turn && (turn.failed === now || turn.tries >= MAX_TRIES)) return 'give-up'
  return 'run'
}
