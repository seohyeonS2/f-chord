/** 그림에 쓰는 몸통 모양: dreadnought, orchestra, mini */
export type BodyShape = 'dreadnought' | 'orchestra' | 'mini'

export type CatalogEntry = {
  slug: string
  /** 화면에 쓰는 이름. GenRank의 영문 이름도 이것으로 통일한다. */
  name: string
  /** 같은 모델을 가리키는 GenRank slug. 확실히 같은 모델만 넣는다. 위의 slug는 적지 않아도 연결된다. */
  genrankSlugs: string[]
  /** slug가 바뀌었을 때 쓰는 GenRank 이름. 대소문자만 빼고 글자가 정확히 같아야 연결한다. */
  genrankNames: string[]
  shape: BodyShape | null
  /** 치수는 출처 페이지에서 그 모델의 숫자를 본 것만. 못 찾았으면 null. */
  nutMm: number | null
  scaleMm: number | null
  sourceUrl: string | null
  note: string
}

export const CATALOG: CatalogEntry[] = [
  {
    slug: 'cort-ad810',
    name: '콜트 AD810',
    genrankSlugs: ['ad810', '콜트-ad810'],
    genrankNames: ['AD810', '콜트 AD810', 'Cort AD810'],
    shape: 'dreadnought',
    nutMm: 43,
    scaleMm: 648,
    sourceUrl: 'https://www.cortguitars.com/?p=19937',
    note: '제조사 AD810E 페이지. 판매처 일부는 줄 길이를 643으로 적음.',
  },
  {
    slug: 'yamaha-f310',
    name: '야마하 F310',
    genrankSlugs: [],
    genrankNames: ['Yamaha F310', '야마하 F310'],
    shape: 'dreadnought',
    nutMm: 43,
    scaleMm: 634,
    sourceUrl:
      'https://usa.yamaha.com/products/musical_instruments/guitars_basses/ac_guitars/f_fx/specs.html',
    note: '제조사 페이지.',
  },
  {
    slug: 'gopherwood-g110',
    name: '고퍼우드 G110',
    genrankSlugs: ['gopherwood-g110-acoustic-guitar'],
    genrankNames: ['Gopherwood G110 acoustic guitar', 'Gopherwood G110', '고퍼우드 G110'],
    shape: 'orchestra',
    nutMm: 43,
    scaleMm: 648,
    sourceUrl: 'https://gopherwood.co.kr/product/gopherwood-g110/147/category/1/display/2/',
    note: '제조사 페이지. 이름이 같은 콜트의 일렉기타 G110과 다름.',
  },
  {
    slug: 'hex-f100',
    name: '헥스 F100',
    genrankSlugs: ['hex-f100-acoustic-guitar', 'hex-f100m'],
    genrankNames: ['Hex F100 acoustic guitar', 'Hex F100', 'Hex F100M', '헥스 F100'],
    shape: 'orchestra',
    nutMm: 44,
    scaleMm: 648,
    sourceUrl: 'https://www.legatomusiccenter.com/shop/musical-instruments/guitars/hex-hive-f100/',
    note: '판매처 사양표(1 3/4인치, 25 1/2인치). M은 무광 마감 표시. 넥이 좁은 F100 Slim은 다른 모델.',
  },
  {
    slug: 'hex-f70-m-bt',
    name: '헥스 F70 M/BT',
    genrankSlugs: ['헥스-f70-m-bt'],
    genrankNames: ['헥스 F70 M/BT', 'Hex F70 M/BT'],
    shape: 'orchestra',
    nutMm: 44,
    scaleMm: 648,
    sourceUrl:
      'https://www.procraftindia.com/products/hex-f70m-acoustic-and-semi-acoustic-guitar-bt',
    note: '판매처 페이지(블랙 탑).',
  },
  {
    slug: 'cort-earth100',
    name: '콜트 Earth100',
    genrankSlugs: ['earth-100', '콜트-어스100'],
    genrankNames: ['Earth 100', '콜트 어스100', '콜트 Earth100'],
    shape: 'dreadnought',
    nutMm: 43,
    scaleMm: 643,
    sourceUrl: 'https://www.thomann.co.uk/cort_earth_100_ns_w_bag.htm',
    note: '판매처 페이지. 콜트 어스 100 OM은 다른 모델.',
  },
  {
    slug: 'gopherwood-i110',
    name: '고퍼우드 i110',
    genrankSlugs: [],
    genrankNames: ['Gopherwood i110', '고퍼우드 i110'],
    shape: 'orchestra',
    nutMm: 43,
    scaleMm: 648,
    sourceUrl: 'https://gopherwoodguitar.com/product/i110/51/display/1/',
    note: '제조사 페이지. 줄이 짧은 i110S는 다른 모델.',
  },
  {
    slug: 'cort-ad880ce',
    name: '콜트 AD880CE',
    genrankSlugs: ['콜트-ad880ce'],
    genrankNames: ['콜트 AD880CE', 'Cort AD880CE'],
    shape: 'dreadnought',
    nutMm: 43,
    scaleMm: 648,
    sourceUrl: 'https://www.cortguitars.com/dp/standard-ad880ce/',
    note: '제조사 페이지.',
  },
  {
    slug: 'swifthorse-bl281',
    name: '스위프트홀스 BL281',
    genrankSlugs: ['스위프트홀스-om-컷어웨이-bl281'],
    genrankNames: ['스위프트홀스 OM 컷어웨이 BL281', '스위프트홀스 BL281'],
    shape: null,
    nutMm: null,
    scaleMm: null,
    sourceUrl: null,
    note: '판매처 사양표에 너트 너비와 줄 길이가 없음.',
  },
  {
    slug: 'cort-af510',
    name: '콜트 AF510',
    genrankSlugs: ['af510', '콜트-af510'],
    genrankNames: ['콜트 AF510', 'Cort AF510', 'AF510'],
    shape: 'orchestra',
    nutMm: 43,
    scaleMm: 648,
    sourceUrl: 'https://www.cortguitars.com/?p=23156',
    note: '제조사 AF510E 페이지.',
  },
  {
    slug: 'cort-ad-mini',
    name: '콜트 AD 미니',
    genrankSlugs: ['cort-ad-mini-s'],
    genrankNames: ['Cort AD Mini S', '콜트 AD 미니'],
    shape: 'mini',
    nutMm: 43,
    scaleMm: 578,
    sourceUrl: 'https://www.cortguitars.com/?p=19933',
    note: '제조사 AD Mini 페이지. GenRank에는 "Cort AD Mini S"로 나옴.',
  },
]
