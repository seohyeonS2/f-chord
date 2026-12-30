const host = process.env.VERCEL_PROJECT_PRODUCTION_URL

/** 공유 이미지와 사이트맵에 쓰는 주소. 다른 도메인이면 SITE_URL로 정한다. */
export const SITE_URL = process.env.SITE_URL ?? (host ? `https://${host}` : 'http://localhost:3000')

export const guitarPath = (slug: string) => `/guitars/${encodeURIComponent(slug)}`
