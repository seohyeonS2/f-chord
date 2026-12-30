import { isPlayable, thirdFretMm } from '@f-chord/core'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { FChordApp } from '../../../components/FChordApp'
import { guitarPath } from '../../../lib/site'
import { getGuitarList } from '../../../server/guitars'

export const revalidate = 3600

// 빌드할 때 기타마다 만들면 API를 한꺼번에 부를 수 있다. 처음 열릴 때 만들어 저장한다.
export const generateStaticParams = () => []

type Props = { params: Promise<{ slug: string }> }

async function load({ params }: Props) {
  const slug = decodeURIComponent((await params).slug)
  const list = await getGuitarList()
  const guitar = list.guitars.find((g) => g.slug === slug)
  if (!guitar) notFound()
  return { list, guitar }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { guitar } = await load(props)
  const title = `${guitar.name} F코드 잡아 보기`
  const description = isPlayable(guitar)
    ? `${guitar.name}의 3번 칸까지는 ${thirdFretMm(guitar)}mm. 사기 전에 폰 화면에서 실제 크기로 F코드를 잡아 보세요.`
    : `${guitar.name}의 치수는 확인 중이에요. 다른 입문용 통기타로 F코드를 잡아 보세요.`
  return { title, description, alternates: { canonical: guitarPath(guitar.slug) } }
}

export default async function GuitarPage(props: Props) {
  const { list, guitar } = await load(props)
  return <FChordApp list={list} initialSlug={guitar.slug} />
}
