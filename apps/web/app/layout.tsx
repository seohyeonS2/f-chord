import type { Metadata, Viewport } from 'next'
import { Do_Hyeon, Gothic_A1 } from 'next/font/google'
import type { ReactNode } from 'react'
import { SITE_URL } from '../lib/site'
import './globals.css'

// 한글 글꼴은 여러 조각으로 나뉘어 있어서 미리 받지 않고 쓰는 조각만 받는다.
const title = Do_Hyeon({ weight: '400', preload: false, variable: '--font-title' })
const body = Gothic_A1({
  weight: ['400', '600', '800'],
  preload: false,
  variable: '--font-body',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'F코드 | 입문용 통기타, 사기 전에 잡아 보기',
    template: '%s | F코드',
  },
  description:
    'AI가 추천한 입문용 통기타를 사기 전에, 폰 화면에 실제 크기로 뜬 지판에서 F코드를 잡아 보세요.',
  openGraph: { siteName: 'F코드', locale: 'ko_KR', type: 'website' },
}

// 손가락 여러 개를 대도 화면이 확대되면 안 된다. 확대되면 실제 크기가 아니다.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#ffffff',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${title.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  )
}
