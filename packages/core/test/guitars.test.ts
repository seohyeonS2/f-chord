import { expect, test } from 'vitest'
import {
  CATALOG,
  closerGuitar,
  isPlayable,
  linkToCatalog,
  mergeGuitars,
  parseResults,
  thirdFretMm,
  type EntityMentions,
} from '../src/index.ts'
import fake from './fake/question-results.fake.json' with { type: 'json' }

const entity = (id: string, name: string, mentions = 1): EntityMentions => ({
  id,
  slug: null,
  name,
  mentions,
  trials: 24,
})
const find = (slug: string) => {
  const guitar = mergeGuitars([]).find((g) => g.slug === slug)
  if (!guitar || !isPlayable(guitar)) throw new Error(slug)
  return guitar
}

test('아직 이름으로만 연결되는 기타 (ID를 채우면 여기서 지운다)', () => {
  const aliasOnly = CATALOG.filter((entry) => entry.genrankId === null).map((entry) => entry.slug)
  expect(aliasOnly).toEqual([
    'cort-ad810',
    'yamaha-f310',
    'gopherwood-i110',
    'cort-earth100',
    'cort-af510',
    'cort-ad-mini',
    'gopherwood-g110',
    'hex-f100',
  ])
})

test('치수가 있으면 출처도 있고, 이름과 주소는 겹치지 않는다', () => {
  for (const entry of CATALOG) {
    expect(entry.nutMm === null, entry.slug).toBe(entry.scaleMm === null)
    if (entry.scaleMm !== null) expect(entry.sourceUrl, entry.slug).toMatch(/^https:/)
  }
  const aliases = CATALOG.flatMap((entry) => entry.aliases)
  expect(new Set(aliases).size).toBe(aliases.length)
  expect(new Set(CATALOG.map((entry) => entry.slug)).size).toBe(CATALOG.length)
})

test('ID로 먼저 짝짓고, ID가 빈 기타만 정확히 같은 이름으로 짝짓는다', () => {
  const [first, ...rest] = CATALOG
  const catalog = [{ ...first!, genrankId: 'id-1' }, ...rest]
  expect(linkToCatalog(entity('id-1', '바뀐 이름'), catalog)).toMatchObject({ by: 'id' })
  expect(linkToCatalog(entity('id-2', 'AD810'), catalog)).toBeNull()
  expect(linkToCatalog(entity('id-2', 'F310'), catalog)).toMatchObject({ by: 'alias' })
  expect(linkToCatalog(entity('id-2', 'F310BK'), catalog)).toBeNull()
})

test('치수를 모르는 기타도 언급 수 자리에 남는다', () => {
  const guitars = mergeGuitars(parseResults(fake).entities)
  expect(guitars.map((g) => [g.name, g.mentions?.count ?? null, isPlayable(g)])).toEqual([
    ['콜트 AD810', 17, true],
    ['야마하 F310', 15, true],
    ['고퍼우드 G110', 12, false],
    ['헥스 F100', 10, false],
    ['고퍼우드 i110', 9, true],
    ['없는 기타 X1', 7, false],
    ['콜트 Earth100', 4, true],
    ['콜트 AD 미니', 2, true],
    ['콜트 AF510', null, true],
  ])
})

test('같은 기타가 두 이름으로 와도 주소가 겹치거나 수가 더해지지 않는다', () => {
  const guitars = mergeGuitars([entity('a', 'AD810', 9), entity('b', '콜트 AD810', 3)])
  expect(guitars.slice(0, 2).map((g) => [g.slug, g.mentions?.count])).toEqual([
    ['cort-ad810', 9],
    ['b', 3],
  ])
})

test('응답이 없으면 치수를 아는 기타만, 언급 수 없이', () => {
  const guitars = mergeGuitars([])
  expect(guitars).toHaveLength(6)
  expect(guitars.every((g) => isPlayable(g) && g.mentions === null)).toBe(true)
})

test('안 닿으면 칸이 가장 짧은 기타로, 이미 가장 짧으면 없음', () => {
  const guitars = mergeGuitars([])
  const ad810 = find('cort-ad810')
  const mini = find('cort-ad-mini')
  expect(closerGuitar(guitars, ad810)?.slug).toBe('cort-ad-mini')
  expect(thirdFretMm(ad810) - thirdFretMm(mini)).toBe(11)
  expect(closerGuitar(guitars, mini)).toBeNull()
})
