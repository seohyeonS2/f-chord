import { CATALOG, type BodyShape, type CatalogEntry } from './catalog.ts'
import { fretDistanceMm } from './frets.ts'
import type { EntityMentions } from './genrank.ts'

export type Guitar = {
  slug: string
  name: string
  shape: BodyShape | null
  nutMm: number | null
  scaleMm: number | null
  sourceUrl: string | null
  /** API가 준 언급 수. 못 받았거나 응답에 없는 기타면 null. */
  mentions: { count: number; trials: number } | null
}

export type PlayableGuitar = Guitar & { nutMm: number; scaleMm: number }

export function isPlayable(guitar: Guitar): guitar is PlayableGuitar {
  return guitar.nutMm !== null && guitar.scaleMm !== null
}

export type CatalogLink = { entry: CatalogEntry; by: 'id' | 'alias' }

/** GenRank 기타를 치수 표와 연결한다. ID가 먼저고, 표에 ID가 비어 있을 때만 이름을 본다. */
export function linkToCatalog(
  entity: Pick<EntityMentions, 'id' | 'name'>,
  catalog: CatalogEntry[] = CATALOG,
): CatalogLink | null {
  const byId = catalog.find((entry) => entry.genrankId === entity.id)
  if (byId) return { entry: byId, by: 'id' }
  const byAlias = catalog.find(
    (entry) => entry.genrankId === null && entry.aliases.includes(entity.name),
  )
  return byAlias ? { entry: byAlias, by: 'alias' } : null
}

/**
 * 화면에 보일 기타 목록. 언급 수 순으로 놓고, 응답에 없지만 잡아 볼 수 있는 기타를 뒤에 붙인다.
 * 치수를 모르는 기타도 빼지 않는다.
 */
export function mergeGuitars(
  entities: EntityMentions[],
  catalog: CatalogEntry[] = CATALOG,
): Guitar[] {
  const linked = new Set<CatalogEntry>()
  const mentioned = entities.map((entity): Guitar => {
    const mentions = { count: entity.mentions, trials: entity.trials }
    const entry = linkToCatalog(entity, catalog)?.entry
    // 같은 기타가 두 이름으로 오면 많이 언급된 쪽만 표에 연결한다. 두 수를 더하면 한 답변을 두 번 셀 수 있다.
    if (!entry || linked.has(entry)) {
      return { ...UNKNOWN, slug: entity.slug ?? entity.id, name: entity.name, mentions }
    }
    linked.add(entry)
    return { ...fromCatalog(entry), mentions }
  })
  const rest = catalog
    .filter((entry) => !linked.has(entry))
    .map(fromCatalog)
    .filter(isPlayable)
  return [...mentioned, ...rest]
}

const UNKNOWN = { shape: null, nutMm: null, scaleMm: null, sourceUrl: null }

function fromCatalog(entry: CatalogEntry): Guitar {
  const { slug, name, shape, nutMm, scaleMm, sourceUrl } = entry
  return { slug, name, shape, nutMm, scaleMm, sourceUrl, mentions: null }
}

/** 화면에 적는 "3번 칸까지" 거리. 1mm 단위. */
export function thirdFretMm(guitar: PlayableGuitar): number {
  return Math.round(fretDistanceMm(guitar.scaleMm, 3))
}

/** 칸이 가장 짧은 기타. 지금 기타보다 짧은 것이 없으면 null. */
export function closerGuitar(guitars: Guitar[], current: PlayableGuitar): PlayableGuitar | null {
  let closest = current
  for (const guitar of guitars) {
    if (isPlayable(guitar) && thirdFretMm(guitar) < thirdFretMm(closest)) closest = guitar
  }
  return closest === current ? null : closest
}
