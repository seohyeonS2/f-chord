import { expect, type Page } from '@playwright/test'

/** 여러 손가락 터치는 Playwright에 없어서 크롬에 직접 보낸다. */
export async function fingersOn(page: Page, count: number) {
  const targets = page.locator('.neck rect[rx="5"]')
  await expect(targets).toHaveCount(count)
  const points = await targets.evaluateAll((rects) =>
    rects.map((rect, id) => {
      const { x, y, width, height } = rect.getBoundingClientRect()
      return { id, x: x + width / 2, y: y + height / 2 }
    }),
  )
  const chrome = await page.context().newCDPSession(page)
  let down = 0
  return {
    /** 이 손가락들만 닿아 있게 한다. */
    async press(ids: number[]) {
      const type = ids.length > down ? 'touchStart' : 'touchEnd'
      down = ids.length
      await chrome.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: ids.map((i) => points[i]!),
      })
    },
  }
}

export async function holdAll(page: Page, count: number) {
  const fingers = await fingersOn(page, count)
  await fingers.press(points(count))
}
const points = (count: number) => Array.from({ length: count }, (_, i) => i)
