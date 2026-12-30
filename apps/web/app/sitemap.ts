import type { MetadataRoute } from 'next'
import { SITE_URL, guitarPath } from '../lib/site'
import { getGuitarList } from '../server/guitars'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { guitars } = await getGuitarList()
  return ['/', ...guitars.map((guitar) => guitarPath(guitar.slug))].map((path) => ({
    url: SITE_URL + path,
  }))
}
