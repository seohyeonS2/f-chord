import { expect, type Page } from '@playwright/test'
import { CARD_WIDTH_MM } from '../lib/screen-scale'
import { test } from './state'

test('기타 고르기부터 진짜 F까지', async ({ page, state }) => {
  await page.goto('/')
  await expect(page.locator('.rk')).toHaveCount(state === 'mentions' ? 8 : 0)
  await page.getByRole('radio', { name: '야마하 F310' }).click()
  await expect(page.getByRole('heading', { name: '야마하 F310' })).toBeVisible()
  await expect(page).toHaveURL('/guitars/yamaha-f310')
  await expectNoOverflow(page)

  await page.getByRole('button', { name: '잡아 보기' }).click()
  const cardPx = await fitCard(page)
  // 3번 칸(634mm 기타는 100.87mm) 위아래로 13mm를 더 그린다.
  const box = (await page.locator('.neck').boundingBox())!
  expect(Math.abs(box.height - (113.87 * cardPx) / CARD_WIDTH_MM)).toBeLessThan(1)
  await expectNoOverflow(page)

  await holdAll(page, 3)
  await expect(page.getByRole('heading', { name: '잡았어요' })).toBeVisible()
  await expectNoOverflow(page)
  await page.getByRole('button', { name: '여섯 줄 다 잡기' }).click()
  await expectNoOverflow(page)

  await holdAll(page, 4)
  await expect(page.getByRole('heading', { name: '손이 닿아요' })).toBeVisible()
  await expectNoOverflow(page)
  await page.getByRole('button', { name: '다른 기타 잡기' }).click()
  await expect(page.getByRole('heading', { name: 'F코드' })).toBeVisible()
})

test('하나를 떼면 3초가 다시 시작된다', async ({ page }) => {
  await page.goto('/guitars/cort-ad810')
  await page.getByRole('button', { name: '잡아 보기' }).click()
  await fitCard(page)

  const fingers = await fingersOn(page, 3)
  const timer = page.locator('.sec')
  await fingers.press([0, 1, 2])
  await expect(timer).toHaveText(/^1\./)
  await fingers.press([0, 1])
  await expect(timer).toHaveText('3초')

  // 다시 다 누르면 남은 1초가 아니라 처음부터 센다.
  await fingers.press([0, 1, 2])
  await expect(timer).toHaveText(/^2\./)
  await expect(page.getByRole('heading', { name: '잡았어요' })).toBeVisible()
})

test('안 닿으면 칸이 더 짧은 기타로 안내한다', async ({ page }) => {
  await page.goto('/guitars/cort-ad810')
  await page.getByRole('button', { name: '잡아 보기' }).click()
  await fitCard(page)
  const neck = page.locator('.neck')
  const before = (await neck.boundingBox())!.height

  await page.getByRole('button', { name: '안 닿아요' }).click()
  await expect(page.getByRole('heading', { name: '11mm 더 가까운 기타' })).toBeVisible()
  await expect(page.getByText('콜트 AD 미니')).toBeVisible()
  await expectNoOverflow(page)

  await page.getByRole('button', { name: '잡아 보기' }).click()
  await expect(page).toHaveURL('/guitars/cort-ad-mini')
  expect((await neck.boundingBox())!.height).toBeLessThan(before)
})

/** 선을 조금 끌어 카드에 맞춘다. 맞춘 너비(px)를 돌려준다. */
async function fitCard(page: Page): Promise<number> {
  const edge = page.getByRole('slider', { name: '카드 너비' })
  const before = Number(await edge.getAttribute('aria-valuenow'))
  const box = (await edge.boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + 150]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 10, y)
  await page.mouse.up()
  await expect(edge).toHaveAttribute('aria-valuenow', String(before - 20))
  await expectNoOverflow(page)
  await page.getByRole('button', { name: '맞췄어요' }).click()
  return before - 20
}

/** 여러 손가락 터치는 Playwright에 없어서 크롬에 직접 보낸다. */
async function fingersOn(page: Page, count: number) {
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

async function holdAll(page: Page, count: number) {
  const fingers = await fingersOn(page, count)
  await fingers.press(points(count))
}
const points = (count: number) => Array.from({ length: count }, (_, i) => i)

/** 화면 밖으로 나간 것이 있는지 본다. .app이 넘친 것을 잘라 숨기므로 요소마다 잰다. */
async function expectNoOverflow(page: Page) {
  const outside = await page.evaluate(() => {
    const width = document.documentElement.clientWidth
    const scrolls = document.documentElement.scrollWidth > width ? ['페이지'] : []
    // 옆으로 넘기는 기타 목록과, 일부러 삐져나오는 카드 선은 뺀다.
    const wide = [...document.querySelectorAll('.app *:not(.row6 *, .bed *, svg *)')]
      .filter((element) => element.getBoundingClientRect().right > width + 0.5)
      .map((element) => element.className.toString() || element.tagName)
    return [...scrolls, ...wide]
  })
  expect.soft(outside, '가로로 넘친 것').toEqual([])
}
