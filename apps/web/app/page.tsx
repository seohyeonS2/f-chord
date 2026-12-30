import type { Metadata } from 'next'
import { FChordApp } from '../components/FChordApp'
import { getGuitarList } from '../server/guitars'

export const revalidate = 3600

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default async function HomePage() {
  return <FChordApp list={await getGuitarList()} />
}
