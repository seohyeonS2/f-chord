import { test as base } from '@playwright/test'

/** no-key: GenRank 키가 없음, mentions: 언급 수를 받음 */
export type State = 'no-key' | 'mentions'

export const test = base.extend<{ state: State }>({ state: ['no-key', { option: true }] })
