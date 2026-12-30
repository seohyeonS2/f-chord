import { expect, test, vi } from 'vitest'
import { GenrankError, fetchMentions, parseResults, withBackoff } from '../src/index.ts'
import fake from './fake/question-results.fake.json' with { type: 'json' }

const reply = (body: unknown, init?: ResponseInit) =>
  vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), init))

test('모델별 언급 수와 답변 수를 더하고 언급 수 순으로 놓는다', () => {
  const table = parseResults(fake)
  expect(table).toMatchObject({ fromWeek: '2000-01-02', toWeek: '2000-01-23' })
  expect(table.entities[0]).toMatchObject({
    slug: 'ad810',
    name: 'AD810',
    mentions: 17,
    trials: 24,
  })
  const counts = table.entities.map((entity) => entity.mentions)
  expect(counts).toEqual(counts.toSorted((a, b) => b - a))
})

test('한 모델의 칸이 없어도 분모는 줄지 않는다', () => {
  const mini = parseResults(fake).entities.find((entity) => entity.name === 'Cort AD Mini S')
  expect(mini).toMatchObject({ mentions: 2, trials: 24 })
})

test('키는 Authorization 헤더로만 보낸다', async () => {
  const send = reply(fake)
  await fetchMentions({ apiKey: 'test-key', fetch: send })
  const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit]
  expect(url).not.toContain('test-key')
  expect(init.headers).toEqual({ Authorization: 'Bearer test-key' })
})

test('키가 없으면 부르지 않는다', async () => {
  const send = reply(fake)
  await expect(fetchMentions({ apiKey: '', fetch: send })).rejects.toMatchObject({
    reason: 'no-key',
  })
  expect(send).not.toHaveBeenCalled()
})

test.each([
  [401, 'unauthorized'],
  [403, 'unauthorized'],
  [429, 'rate-limited'],
  [500, 'unavailable'],
  [503, 'unavailable'],
])('%i 응답은 %s', async (status, reason) => {
  const send = reply({ error: '', code: '' }, { status, headers: { 'Retry-After': '23' } })
  await expect(fetchMentions({ apiKey: 'k', fetch: send })).rejects.toMatchObject({ reason })
})

test.each([
  ['빈 결과', { ...fake, cells_4w: { from_week: null, to_week: null, cells: [] } }, 'empty'],
  ['기타 없음', { ...fake, entities: [] }, 'empty'],
  ['다른 모양', { hello: 1 }, 'bad-response'],
  ['JSON이 아님', '<html>', 'bad-response'],
])('%s', async (_, body, reason) => {
  await expect(fetchMentions({ apiKey: 'k', fetch: reply(body) })).rejects.toMatchObject({ reason })
})

test('응답이 늦으면 timeout, 연결이 안 되면 unavailable', async () => {
  const never: typeof fetch = (_, init) =>
    new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
    })
  await expect(fetchMentions({ apiKey: 'k', fetch: never, timeoutMs: 5 })).rejects.toMatchObject({
    reason: 'timeout',
  })
  const broken = vi.fn(async () => Promise.reject(new TypeError('fetch failed')))
  await expect(fetchMentions({ apiKey: 'k', fetch: broken })).rejects.toMatchObject({
    reason: 'unavailable',
  })
})

test('실패하면 Retry-After와 최소 시간 중 긴 쪽만큼 다시 부르지 않는다', async () => {
  let now = 0
  const load = vi
    .fn<() => Promise<string>>()
    .mockRejectedValueOnce(new GenrankError('rate-limited', 100))
    .mockResolvedValue('ok')
  const guarded = withBackoff(load, 60, () => now)

  await expect(guarded()).rejects.toMatchObject({ reason: 'rate-limited' })
  now = 99_000
  await expect(guarded()).rejects.toMatchObject({ reason: 'rate-limited' })
  expect(load).toHaveBeenCalledTimes(1)
  now = 100_000
  await expect(guarded()).resolves.toBe('ok')
})
