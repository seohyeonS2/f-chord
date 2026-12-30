import { expect } from '@playwright/test'
import { test } from './state'

// 브라우저가 스크립트를 돌리기 전에 서버가 보낸 글자를 본다. 검색 엔진과 심사하는 사람이 보는 것과 같다.
for (const path of ['/', '/guitars/cort-ad810']) {
  test(`첫 HTML: ${path}`, async ({ request, state }) => {
    const response = await request.get(path)
    expect(response.status()).toBe(200)
    const html = (await response.text()).replaceAll('<!-- -->', '')

    expect(html).toContain('출처: GenRank.com')
    expect(html).toContain('href="https://www.genrank.com/ko-kr/q/music-best-general-4"')
    expect(html).toContain('콜트 AD810')
    expect(html, '언급 수를 순위라고 쓰면 약관에 어긋난다').not.toMatch(/\d+\s*위|순위|랭킹/)

    if (state === 'mentions') {
      expect(html).toContain('17/24')
      expect(html).toContain('2000.01.23 주')
    } else {
      expect(html, '키가 없는데 언급 수가 보인다').not.toMatch(/>\d+\/\d+</)
      expect(html).toContain('언급 수는 준비 중이에요.')
    }
  })
}
