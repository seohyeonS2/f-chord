// GenRank API 클라이언트. 서버에서만 부른다. 응답 모양: https://www.genrank.com/api/v2/docs.md
export const QUESTION_PAGE_URL = 'https://www.genrank.com/ko-kr/q/music-best-general-4'
const RESULTS_URL =
  'https://www.genrank.com/api/v2/questions/music-best-general-4/results?language=ko'

export type EntityMentions = {
  id: string
  slug: string | null
  name: string
  /** 최근 4주 답변 중 이 기타가 나온 수. 모델별 값을 우리가 더한 것이라 GenRank의 순위가 아니다. */
  mentions: number
  trials: number
}

export type MentionTable = {
  /** 셈에 들어간 첫 주와 마지막 주(일요일, YYYY-MM-DD) */
  fromWeek: string
  toWeek: string
  entities: EntityMentions[]
}

export type GenrankFailure =
  'no-key' | 'unauthorized' | 'rate-limited' | 'unavailable' | 'timeout' | 'empty' | 'bad-response'

export class GenrankError extends Error {
  readonly reason: GenrankFailure
  readonly retryAfterSeconds: number

  constructor(reason: GenrankFailure, retryAfterSeconds = 0) {
    super(`GenRank: ${reason}`)
    this.name = 'GenrankError'
    this.reason = reason
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export async function fetchMentions(options: {
  apiKey: string | undefined
  fetch?: typeof fetch
  timeoutMs?: number
}): Promise<MentionTable> {
  const { apiKey, fetch: send = fetch, timeoutMs = 8000 } = options
  if (!apiKey) throw new GenrankError('no-key')

  let body: unknown
  try {
    const response = await send(RESULTS_URL, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) throw failureOf(response)
    body = await response.json()
  } catch (error) {
    if (error instanceof GenrankError) throw error
    if (error instanceof Error && error.name === 'TimeoutError') throw new GenrankError('timeout')
    if (error instanceof SyntaxError) throw new GenrankError('bad-response')
    throw new GenrankError('unavailable')
  }
  return parseResults(body)
}

function failureOf(response: Response): GenrankError {
  const retryAfter = Number(response.headers.get('Retry-After')) || 0
  if (response.status === 401 || response.status === 403) return new GenrankError('unauthorized')
  if (response.status === 429) return new GenrankError('rate-limited', retryAfter)
  return new GenrankError('unavailable', retryAfter)
}

type Cell = { model_id: string; entity_id: string; mentions: number; trials: number }
type ResultsBody = {
  week_start: string | null
  cells_4w: { from_week: string | null; to_week: string | null; cells: Cell[] }
  entities: { id: string; slug: string | null; name: string }[]
}

export function parseResults(body: unknown): MentionTable {
  if (!isResultsBody(body)) throw new GenrankError('bad-response')
  const { cells, from_week, to_week } = body.cells_4w
  const toWeek = to_week ?? body.week_start
  if (!toWeek || cells.length === 0 || body.entities.length === 0) throw new GenrankError('empty')

  // 분모는 질문 전체의 답변 수다. 어떤 모델의 칸이 빠진 기타도 분모가 줄지 않게 모델별로 한 번씩만 더한다.
  const trialsByModel = new Map<string, number>()
  const mentionsByEntity = new Map<string, number>()
  for (const cell of cells) {
    trialsByModel.set(cell.model_id, Math.max(trialsByModel.get(cell.model_id) ?? 0, cell.trials))
    mentionsByEntity.set(
      cell.entity_id,
      (mentionsByEntity.get(cell.entity_id) ?? 0) + cell.mentions,
    )
  }
  const trials = [...trialsByModel.values()].reduce((sum, n) => sum + n, 0)

  const entities = body.entities.map(({ id, slug, name }) => ({
    id,
    slug,
    name,
    mentions: mentionsByEntity.get(id) ?? 0,
    trials,
  }))
  entities.sort((a, b) => b.mentions - a.mentions)
  return { fromWeek: from_week ?? toWeek, toWeek, entities }
}

function isResultsBody(body: unknown): body is ResultsBody {
  const b = body as Partial<ResultsBody> | null
  return (
    Array.isArray(b?.entities) &&
    Array.isArray(b.cells_4w?.cells) &&
    b.entities.every((e) => typeof e?.id === 'string' && typeof e.name === 'string') &&
    b.cells_4w.cells.every((c) => Number.isInteger(c?.mentions) && Number.isInteger(c.trials))
  )
}

/** 실패하면 쉬는 시간 동안 다시 부르지 않고 같은 실패를 돌려준다. 한도(하루 100번)를 지키기 위한 것. */
export function withBackoff<T>(
  load: () => Promise<T>,
  minWaitSeconds: number,
  now: () => number = Date.now,
): () => Promise<T> {
  let failure: { error: unknown; until: number } | null = null
  return async () => {
    if (failure && now() < failure.until) throw failure.error
    try {
      const value = await load()
      failure = null
      return value
    } catch (error) {
      const asked = error instanceof GenrankError ? error.retryAfterSeconds : 0
      failure = { error, until: now() + Math.max(asked, minWaitSeconds) * 1000 }
      throw error
    }
  }
}
