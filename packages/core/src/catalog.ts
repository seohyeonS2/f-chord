/** 그림에 쓰는 몸통 모양: dreadnought, orchestra, mini */
export type BodyShape = 'dreadnought' | 'orchestra' | 'mini'

export type CatalogEntry = {
  slug: string
  name: string
  /** GenRank 기타 ID. 키를 받은 뒤 `pnpm match-report`로 알아내 채운다. */
  genrankId: string | null
  /** ID를 채우기 전까지만 쓰는 이름. 글자가 정확히 같아야 연결된다. */
  aliases: string[]
  shape: BodyShape | null
  /** 치수는 출처가 있는 것만. 못 찾았으면 null. */
  nutMm: number | null
  scaleMm: number | null
  sourceUrl: string | null
  note: string
}

export const CATALOG: CatalogEntry[] = [
  {
    slug: 'cort-ad810',
    name: '콜트 AD810',
    genrankId: null,
    aliases: ['콜트 AD810', 'AD810'],
    shape: 'dreadnought',
    nutMm: 43,
    scaleMm: 648,
    sourceUrl: 'https://www.cortguitars.com/?p=19937',
    note: '제조사 AD810E 페이지. 판매처 일부는 줄 길이를 643으로 적음.',
  },
  {
    slug: 'yamaha-f310',
    name: '야마하 F310',
    genrankId: null,
    aliases: ['야마하 F310', 'F310'],
    shape: 'dreadnought',
    nutMm: 43,
    scaleMm: 634,
    sourceUrl:
      'https://usa.yamaha.com/products/musical_instruments/guitars_basses/ac_guitars/f_fx/specs.html',
    note: '제조사 페이지.',
  },
  {
    slug: 'gopherwood-i110',
    name: '고퍼우드 i110',
    genrankId: null,
    aliases: ['고퍼우드 i110', 'i110'],
    shape: 'orchestra',
    nutMm: 43,
    scaleMm: 648,
    sourceUrl: 'https://reverb.com/item/98318337-gopherwood-guitars-i110',
    note: '중고 매물 1건뿐인 약한 근거. 더 나은 출처를 찾으면 바꿀 것.',
  },
  {
    slug: 'cort-earth100',
    name: '콜트 Earth100',
    genrankId: null,
    aliases: ['콜트 Earth100', 'Earth100'],
    shape: 'dreadnought',
    nutMm: 43,
    scaleMm: 643,
    sourceUrl: 'https://www.thomann.co.uk/cort_earth_100_ns_w_bag.htm',
    note: '판매처 페이지.',
  },
  {
    slug: 'cort-af510',
    name: '콜트 AF510',
    genrankId: null,
    aliases: ['콜트 AF510', 'AF510'],
    shape: 'orchestra',
    nutMm: 43,
    scaleMm: 648,
    sourceUrl: 'https://www.cortguitars.com/?p=23156',
    note: '제조사 AF510E 페이지.',
  },
  {
    slug: 'cort-ad-mini',
    name: '콜트 AD 미니',
    genrankId: null,
    aliases: ['콜트 AD 미니', 'AD 미니', 'AD미니S', '콜트 AD미니S'],
    shape: 'mini',
    nutMm: 43,
    scaleMm: 578,
    sourceUrl: 'https://www.cortguitars.com/?p=19933',
    note: '제조사 페이지. GenRank 답에는 "AD미니S"로 나옴.',
  },
  {
    slug: 'gopherwood-g110',
    name: '고퍼우드 G110',
    genrankId: null,
    aliases: ['고퍼우드 G110', 'G110'],
    shape: null,
    nutMm: null,
    scaleMm: null,
    sourceUrl: null,
    note: '치수를 못 찾음.',
  },
  {
    slug: 'hex-f100',
    name: '헥스 F100',
    genrankId: null,
    aliases: ['헥스 F100', 'F100'],
    shape: null,
    nutMm: null,
    scaleMm: null,
    sourceUrl: null,
    note: '치수를 못 찾음.',
  },
]
