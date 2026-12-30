import { expect, type Page } from '@playwright/test'
import { fingersOn, holdAll } from './fingers'
import { test } from './state'

// 주소창이 펴져 있을 때 보이는 높이와, 카드로 맞췄을 때의 1mm당 px
const PHONES = [
  { name: '아이폰 SE', width: 375, height: 553, pxPerMm: 6.42 },
  { name: '아이폰 13 미니', width: 375, height: 629, pxPerMm: 6.42 },
  { name: '아이폰 15', width: 393, height: 659, pxPerMm: 6.03 },
  { name: '안드로이드', width: 360, height: 650, pxPerMm: 5.6 },
]

// 화면 크기를 직접 정하므로 한 번만 돌린다.
test.beforeEach(({ state }, { project }) => {
  test.skip(state !== 'no-key' || !project.name.includes('390'), '한 번만 돌린다')
})

for (const { name, width, height, pxPerMm } of PHONES) {
  test(`${name} ${width}x${height}: 동그라미가 모두 보이고 눌린다`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/guitars/cort-ad810')
    await page.getByRole('button', { name: '잡아 보기' }).click()
    await expect(page.getByRole('button', { name: '맞췄어요' })).toBeInViewport({ ratio: 1 })

    await startWith(page, pxPerMm)
    await expectAllVisible(page, 3)
    await expectButtonsVisible(page)
    const seconds = await page.locator('.sec').evaluate((element) => {
      const text = document.createRange()
      text.selectNodeContents(element)
      return text.getBoundingClientRect().right
    })
    expect(seconds, '초가 지판에 가린다').toBeLessThan(
      (await page.locator('.neck').boundingBox())!.x,
    )

    // 화면이 짧아도 지판은 줄지 않는다: AD810의 3번 칸 103.1mm에 위아래 13mm
    const box = (await page.locator('.neck').boundingBox())!
    expect(Math.abs(box.height / pxPerMm - 116.1)).toBeLessThan(0.1)
    await holdAll(page, 3)
    await page.getByRole('button', { name: '여섯 줄 다 잡기' }).click()

    await expectAllVisible(page, 4)
    await expectButtonsVisible(page)
    await holdAll(page, 4)
    await expect(page.getByRole('heading', { name: '손이 닿아요' })).toBeVisible()
  })
}

test('밀린 지판에서도 누른 자리만 눌린다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 553 })
  await startWith(page, 6.42)
  const fingers = await fingersOn(page, 3)
  const black = page.locator('.neck rect[rx="5"][fill="#141212"]')
  for (const i of [0, 1, 2]) {
    await fingers.press([i])
    await expect(black).toHaveCount(1)
    await expect(page.locator('.neck rect[rx="5"]').nth(i)).toHaveAttribute('fill', '#141212')
    await fingers.press([])
    await expect(black).toHaveCount(0)
  }
})

test('누르는 중에 주소창이 펴져도 지판은 뗀 뒤에 움직인다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await startWith(page, 6.42)
  const top = async () => (await page.locator('.neck').boundingBox())!.y
  const before = await top()
  const fingers = await fingersOn(page, 3)
  await fingers.press([0])
  await page.setViewportSize({ width: 375, height: 553 })
  await page.waitForTimeout(200)
  expect(await top()).toBe(before)
  await fingers.press([])
  await expect.poll(top).toBeLessThan(before)
  await expectAllVisible(page, 3)
})

test('충분히 큰 화면에서는 밀지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await startWith(page, 6.03)
  expect((await page.locator('.neck').boundingBox())!.y).toBe(0)
})

/** 카드로 이미 맞춘 폰처럼 시작한다. */
async function startWith(page: Page, pxPerMm: number) {
  await page.goto('/guitars/cort-ad810')
  await page.evaluate((value) => localStorage.setItem('pxmm', String(value)), pxPerMm)
  await page.getByRole('button', { name: '잡아 보기' }).click()
}

async function expectAllVisible(page: Page, count: number) {
  const targets = page.locator('.neck rect[rx="5"]')
  await expect(targets).toHaveCount(count)
  const { height } = page.viewportSize()!
  for (const target of await targets.all()) {
    const box = (await target.boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.y + box.height).toBeLessThanOrEqual(height)
  }
}

/** 옆 버튼이 모두 화면 안에 있고, 화면이 밀려서 사라지지도 않는다. */
async function expectButtonsVisible(page: Page) {
  for (const name of ['안 닿아요', '크기', '다른 기타']) {
    await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
  }
  const extra = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  expect(extra, '세로로 밀린다').toBeLessThanOrEqual(0)
}
