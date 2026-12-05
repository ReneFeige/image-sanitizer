import { expect, test } from '@playwright/test'

test('exports redacted pixels as opaque black', async ({ page }) => {
  await page.goto('/')

  const result = await page.evaluate(async () => {
    const helperModule = '/tests/browser/helpers/imageTestUtils.ts'

    const { createTestImage, exportTestImage, readImagePixels } = (await import(
      helperModule
    )) as typeof import('./helpers/imageTestUtils')

    const sourceBlob = await createTestImage(16, 12)

    const exportedBlob = await exportTestImage(sourceBlob, 16, 12, [
      { x: 2, y: 3, width: 4, height: 3 },
    ])

    return {
      type: exportedBlob.type,
      image: await readImagePixels(exportedBlob),
    }
  })

  expect(result.type).toBe('image/png')
  expect(result.image.width).toBe(16)
  expect(result.image.height).toBe(12)

  for (let y = 3; y <= 5; y++) {
    for (let x = 2; x <= 5; x++) {
      const index = (y * 16 + x) * 4
      const pixel = result.image.pixels.slice(index, index + 4)

      expect(pixel, `Pixel (${x}, ${y})`).toEqual([0, 0, 0, 255])
    }
  }
})

test('redacts overlapping and fractional rectangles without changing other pixels', async ({
  page,
}) => {
  await page.goto('/')

  const result = await page.evaluate(async () => {
    const helperModule = '/tests/browser/helpers/imageTestUtils.ts'

    const { createTestImage, exportTestImage, readImagePixels } = (await import(
      helperModule
    )) as typeof import('./helpers/imageTestUtils')

    const sourceBlob = await createTestImage(16, 12)
    const source = await readImagePixels(sourceBlob)

    const exportedBlob = await exportTestImage(sourceBlob, 16, 12, [
      { x: 2.4, y: 1.6, width: 4.2, height: 3.7 },
      { x: 10, y: 2, width: 3, height: 3 },
      { x: 0, y: 9.5, width: 3.2, height: 2.5 },
      { x: 14.2, y: 0, width: 1.8, height: 1.4 },
      { x: 5, y: 4, width: 4, height: 3 },
    ])

    return {
      source,
      exported: await readImagePixels(exportedBlob),
    }
  })

  expect(result.source.width).toBe(16)
  expect(result.source.height).toBe(12)
  expect(result.exported.width).toBe(16)
  expect(result.exported.height).toBe(12)

  expect(result.source.pixels).toHaveLength(16 * 12 * 4)
  expect(result.exported.pixels).toHaveLength(16 * 12 * 4)

  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 16; x++) {
      const index = (y * 16 + x) * 4

      const isRedacted =
        (x >= 2 && x <= 6 && y >= 1 && y <= 5) ||
        (x >= 10 && x <= 12 && y >= 2 && y <= 4) ||
        (x >= 0 && x <= 3 && y >= 9 && y <= 11) ||
        (x >= 14 && x <= 15 && y >= 0 && y <= 1) ||
        (x >= 5 && x <= 8 && y >= 4 && y <= 6)

      const sourcePixel = result.source.pixels.slice(index, index + 4)
      const exportedPixel = result.exported.pixels.slice(index, index + 4)

      expect(sourcePixel, `Source pixel (${x}, ${y})`).toEqual([
        40 + x * 10,
        60 + y * 12,
        180,
        255,
      ])

      const expectedPixel = isRedacted ? [0, 0, 0, 255] : sourcePixel

      expect(exportedPixel, `Exported pixel (${x}, ${y})`).toEqual(
        expectedPixel,
      )
    }
  }
})

test('redacted pixels are independent of their original content', async ({
  page,
}) => {
  await page.goto('/')

  const result = await page.evaluate(async () => {
    const helperModule = '/tests/browser/helpers/imageTestUtils.ts'

    const { createTestImage, exportTestImage, readImagePixels } = (await import(
      helperModule
    )) as typeof import('./helpers/imageTestUtils')

    const firstSourceBlob = await createTestImage(16, 12, 180)
    const secondSourceBlob = await createTestImage(16, 12, 40)

    const rectangles = [{ x: 4, y: 3, width: 8, height: 6 }]

    const firstExportedBlob = await exportTestImage(
      firstSourceBlob,
      16,
      12,
      rectangles,
    )

    const secondExportedBlob = await exportTestImage(
      secondSourceBlob,
      16,
      12,
      rectangles,
    )

    return {
      firstSource: await readImagePixels(firstSourceBlob),
      secondSource: await readImagePixels(secondSourceBlob),
      firstExport: await readImagePixels(firstExportedBlob),
      secondExport: await readImagePixels(secondExportedBlob),
    }
  })

  for (const image of Object.values(result)) {
    expect(image.width).toBe(16)
    expect(image.height).toBe(12)
    expect(image.pixels).toHaveLength(16 * 12 * 4)
  }

  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 16; x++) {
      const index = (y * 16 + x) * 4

      const firstSourcePixel = result.firstSource.pixels.slice(index, index + 4)

      const secondSourcePixel = result.secondSource.pixels.slice(
        index,
        index + 4,
      )

      const firstExportPixel = result.firstExport.pixels.slice(index, index + 4)

      const secondExportPixel = result.secondExport.pixels.slice(
        index,
        index + 4,
      )

      expect(firstSourcePixel, `First source pixel (${x}, ${y})`).toEqual([
        40 + x * 10,
        60 + y * 12,
        180,
        255,
      ])

      expect(secondSourcePixel, `Second source pixel (${x}, ${y})`).toEqual([
        40 + x * 10,
        60 + y * 12,
        40,
        255,
      ])

      const isRedacted = x >= 4 && x <= 11 && y >= 3 && y <= 8

      if (isRedacted) {
        expect(firstExportPixel, `First redacted pixel (${x}, ${y})`).toEqual([
          0, 0, 0, 255,
        ])

        expect(secondExportPixel, `Second redacted pixel (${x}, ${y})`).toEqual(
          [0, 0, 0, 255],
        )
      } else {
        expect(firstExportPixel, `First unchanged pixel (${x}, ${y})`).toEqual(
          firstSourcePixel,
        )

        expect(
          secondExportPixel,
          `Second unchanged pixel (${x}, ${y})`,
        ).toEqual(secondSourcePixel)
      }
    }
  }
})

test('exports a PNG with a valid basic file structure', async ({ page }) => {
  await page.goto('/')

  const result = await page.evaluate(async () => {
    const helperModule = '/tests/browser/helpers/imageTestUtils.ts'

    const { createTestImage, exportTestImage, readPngChunkTypes } =
      (await import(helperModule)) as typeof import('./helpers/imageTestUtils')

    const sourceBlob = await createTestImage(16, 12)

    const exportedBlob = await exportTestImage(sourceBlob, 16, 12, [
      { x: 2, y: 3, width: 4, height: 3 },
    ])

    return {
      type: exportedBlob.type,
      chunkTypes: await readPngChunkTypes(exportedBlob),
    }
  })

  expect(result.type).toBe('image/png')

  // IHDR must be the first chunk and occur exactly once.
  expect(result.chunkTypes[0]).toBe('IHDR')
  expect(result.chunkTypes.filter((type) => type === 'IHDR')).toHaveLength(1)

  // PNG files must contain at least one image data chunk.
  expect(result.chunkTypes).toContain('IDAT')

  // IEND must be the final chunk.
  expect(result.chunkTypes.at(-1)).toBe('IEND')
})
