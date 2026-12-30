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
  /** API가 준 언급 수. 못 받았으면 null. */
  mentions: { count: number; trials: number } | null
}

export type PlayableGuitar = Guitar & { nutMm: number; scaleMm: number }

export function isPlayable(guitar: Guitar): guitar is PlayableGuitar {
  return guitar.nutMm !== null && guitar.scaleMm !== null
}

export type CatalogLink = { entry: CatalogEntry; by: 'slug' | 'name' }

/** GenRank 기타를 치수 표와 연결한다. */
export function linkToCatalog(
  entity: Pick<EntityMentions, 'slug' | 'name'>,
  catalog: CatalogEntry[] = CATALOG,
): CatalogLink | null {
  const { slug } = entity
  const name = entity.name.trim().toLowerCase()
  const bySlug = catalog.find(
    (entry) => slug !== null && (entry.slug === slug || entry.genrankSlugs.includes(slug)),
  )
  if (bySlug) return { entry: bySlug, by: 'slug' }
  const byName = catalog.find((entry) => entry.genrankNames.some((n) => n.toLowerCase() === name))
  return byName ? { entry: byName, by: 'name' } : null
}

const TOP = 10

/**
 * 화면에 보일 기타 목록. 언급 수 순으로 상위 10개와, 그 밖에 언급된 기타 중 잡아 볼 수 있는 것.
 * 상위 10개는 치수를 몰라도 빼지 않는다. 언급 수를 못 받았으면 표에서 잡아 볼 수 있는 기타를 준다.
 */
export function mergeGuitars(
  entities: EntityMentions[],
  catalog: CatalogEntry[] = CATALOG,
): Guitar[] {
  const bySlug = new Map<string, Guitar>()
  for (const entity of entities) {
    if (entity.mentions === 0) continue
    const mentions = { count: entity.mentions, trials: entity.trials }
    const entry = linkToCatalog(entity, catalog)?.entry
    const guitar = entry
      ? { ...fromCatalog(entry), mentions }
      : { ...UNKNOWN, slug: entity.slug ?? entity.id, name: entity.name, mentions }
    // 한 답변에 같은 기타의 두 이름이 함께 나올 수 있어서, 더하면 두 번 센다. 가장 큰 수 하나만 쓴다.
    const seen = bySlug.get(guitar.slug)?.mentions?.count ?? 0
    if (mentions.count > seen) bySlug.set(guitar.slug, guitar)
  }
  if (bySlug.size === 0) return catalog.map(fromCatalog).filter(isPlayable)

  const count = (guitar: Guitar) => guitar.mentions?.count ?? 0
  return [...bySlug.values()]
    .sort((a, b) => count(b) - count(a))
    .filter((guitar, i) => i < TOP || isPlayable(guitar))
}

/** 화면에 나오지만 치수 표에 없는 기타. 연결이 끊겼을 때 로그로 알아채기 위한 것. */
export function unlinkedGuitars(
  entities: EntityMentions[],
  catalog: CatalogEntry[] = CATALOG,
): Guitar[] {
  return mergeGuitars(entities, catalog).filter((g) => !catalog.some((e) => e.slug === g.slug))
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
