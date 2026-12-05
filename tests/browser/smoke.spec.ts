import { expect, test } from '@playwright/test'

test('provides a working browser canvas', async ({ page }) => {
  await page.goto('/')

  const pixel = await page.evaluate(() => {
    const canvas = document.createElement('canvas')

    canvas.width = 1
    canvas.height = 1

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error('Canvas context is not available')
    }

    context.fillStyle = '#000000'
    context.fillRect(0, 0, 1, 1)

    return Array.from(context.getImageData(0, 0, 1, 1).data)
  })

  expect(pixel).toEqual([0, 0, 0, 255])
})
