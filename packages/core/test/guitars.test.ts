import { expect, test } from 'vitest'
import {
  CATALOG,
  closerGuitar,
  isPlayable,
  linkToCatalog,
  mergeGuitars,
  thirdFretMm,
  type EntityMentions,
} from '../src/index.ts'

const entity = (slug: string | null, name: string, mentions = 1): EntityMentions => ({
  id: `id-${name}`,
  slug,
  name,
  mentions,
  trials: 24,
})
const find = (slug: string) => {
  const guitar = mergeGuitars([]).find((g) => g.slug === slug)
  if (!guitar || !isPlayable(guitar)) throw new Error(slug)
  return guitar
}

// 2026-12-27 주 응답의 slug와 이름을 언급 수 순서대로. 언급 수는 순서만 살린 지어낸 값이다.
// 콜트 AD810과 콜트 AF510은 slug를 아직 못 봤다.
const REAL_NAMES: [string | null, string][] = [
  [null, '콜트 AD810'],
  ['yamaha-f310', 'Yamaha F310'],
  ['gopherwood-g110-acoustic-guitar', 'Gopherwood G110 acoustic guitar'],
  ['hex-f100-acoustic-guitar', 'Hex F100 acoustic guitar'],
  ['헥스-f70-m-bt', '헥스 F70 M/BT'],
  ['earth-100', 'Earth 100'],
  ['gopherwood-i110', 'Gopherwood i110'],
  ['콜트-ad880ce', '콜트 AD880CE'],
  ['스위프트홀스-om-컷어웨이-bl281', '스위프트홀스 OM 컷어웨이 BL281'],
  [null, '콜트 AF510'],
  ['gopherwood-g110', 'Gopherwood G110'],
  ['cort-af510', 'Cort AF510'],
  ['맨틱-ag1c', '맨틱 AG1C'],
  ['fs100c', 'FS100C'],
  ['콜트-어스100', '콜트 어스100'],
  ['콜트-어스-100-om', '콜트 어스 100 OM'],
  ['hex-f100m', 'Hex F100M'],
  ['헥스-beta-f70', '헥스 BETA F70'],
  ['cort-ad-mini-s', 'Cort AD Mini S'],
  ['hex-f100', 'HEX F100'],
]
const REAL = REAL_NAMES.map(([slug, name], i) => entity(slug, name, REAL_NAMES.length - i))

test('실제 이름: 같은 기타는 한 번만, 상위 10개와 그 밖에 잡아 볼 수 있는 기타만 한글 이름으로', () => {
  expect(mergeGuitars(REAL).map((g) => [g.name, isPlayable(g)])).toEqual([
    ['콜트 AD810', true],
    ['야마하 F310', true],
    ['고퍼우드 G110', true],
    ['헥스 F100', true],
    ['헥스 F70 M/BT', true],
    ['콜트 Earth100', true],
    ['고퍼우드 i110', true],
    ['콜트 AD880CE', true],
    ['스위프트홀스 BL281', false],
    ['콜트 AF510', true],
    ['콜트 AD 미니', true],
  ])
})

test('다른 모델이거나 애매한 이름은 묶지 않는다', () => {
  const names = ['콜트 어스 100 OM', '헥스 BETA F70', 'FS100C']
  for (const e of REAL.filter((e) => names.includes(e.name))) {
    expect(linkToCatalog(e), e.name).toBeNull()
  }
  expect(linkToCatalog({ slug: 'cort-g110', name: 'Cort G110' })).toBeNull()
})

test('아직 이름으로만 연결되는 기타 (slug를 알게 되면 옮기고 여기서 지운다)', () => {
  const byName = REAL.filter((e) => linkToCatalog(e)?.by === 'name').map((e) => e.name)
  expect(byName).toEqual(['콜트 AD810', '콜트 AF510'])
})

test('묶인 기타의 언급 수는 더하지 않고 가장 큰 수를 쓴다', () => {
  const guitars = mergeGuitars([
    entity('hex-f100', 'HEX F100', 1),
    entity('hex-f100-acoustic-guitar', 'Hex F100 acoustic guitar', 7),
    entity('hex-f100m', 'Hex F100M', 2),
  ])
  expect(guitars.map((g) => [g.slug, g.mentions])).toEqual([['hex-f100', { count: 7, trials: 24 }]])
})

test('언급이 없는 기타는 응답에 있어도 빠진다', () => {
  const guitars = mergeGuitars([entity('yamaha-f310', 'Yamaha F310', 3), entity('x', 'X', 0)])
  expect(guitars.map((g) => g.slug)).toEqual(['yamaha-f310'])
})

test('치수가 있으면 출처도 있고, 주소와 연결할 slug는 겹치지 않는다', () => {
  for (const entry of CATALOG) {
    expect(entry.nutMm === null, entry.slug).toBe(entry.scaleMm === null)
    if (entry.scaleMm !== null) expect(entry.sourceUrl, entry.slug).toMatch(/^https:/)
  }
  const links = CATALOG.flatMap((entry) => entry.genrankSlugs)
  expect(new Set(links).size).toBe(links.length)
  expect(new Set(CATALOG.map((entry) => entry.slug)).size).toBe(CATALOG.length)
})

test('응답이 없으면 치수를 아는 기타만, 언급 수 없이', () => {
  const guitars = mergeGuitars([])
  expect(guitars).toHaveLength(CATALOG.filter((entry) => entry.scaleMm !== null).length)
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
