import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { exportImage } from './exportImage'
import type { Rectangle } from './geometry'
import type { LoadedImage } from './loadImage'

describe('exportImage', () => {
  const image: LoadedImage = {
    url: 'blob:source-image',
    width: 1920,
    height: 1080,
  }

  const rectangle: Rectangle = {
    x: 100,
    y: 200,
    width: 300,
    height: 150,
  }

  const pngBlob = new Blob(['mock PNG data'], {
    type: 'image/png',
  })

  let sourceImage: {
    src: string
    naturalWidth: number
    naturalHeight: number
    decode: ReturnType<typeof vi.fn>
  }

  let context: {
    drawImage: ReturnType<typeof vi.fn>
    fillRect: ReturnType<typeof vi.fn>
    fillStyle: string
    isContextLost?: ReturnType<typeof vi.fn<() => boolean>>
  }

  let canvas: HTMLCanvasElement

  beforeEach(() => {
    sourceImage = {
      src: '',
      naturalWidth: image.width,
      naturalHeight: image.height,
      decode: vi.fn().mockResolvedValue(undefined),
    }

    vi.stubGlobal(
      'Image',
      vi.fn(function () {
        return sourceImage
      }),
    )

    context = {
      drawImage: vi.fn(),
      fillRect: vi.fn(),
      fillStyle: '',
      isContextLost: vi.fn<() => boolean>().mockReturnValue(false),
    }

    canvas = document.createElement('canvas')

    vi.spyOn(canvas, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    )

    vi.spyOn(canvas, 'toBlob').mockImplementation((callback) => {
      callback(pngBlob)
    })

    vi.spyOn(document, 'createElement').mockReturnValue(canvas)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe('image validation', () => {
    const invalidDimensions = [
      { name: 'zero', value: 0 },
      { name: 'negative', value: -1 },
      { name: 'fractional', value: 100.5 },
      { name: 'NaN', value: NaN },
      { name: 'positive infinity', value: Infinity },
      { name: 'negative infinity', value: -Infinity },
      {
        name: 'unsafe integer',
        value: Number.MAX_SAFE_INTEGER + 1,
      },
    ]

    it.each(invalidDimensions)(
      'rejects an image with $name width',
      async ({ value }) => {
        // Arrange
        const invalidImage = { ...image, width: value }

        // Act & Assert
        await expect(exportImage(invalidImage, [])).rejects.toThrow(
          'Invalid image dimensions',
        )

        expect(Image).not.toHaveBeenCalled()
        expect(document.createElement).not.toHaveBeenCalled()
      },
    )

    it.each(invalidDimensions)(
      'rejects an image with $name height',
      async ({ value }) => {
        // Arrange
        const invalidImage = { ...image, height: value }

        // Act & Assert
        await expect(exportImage(invalidImage, [])).rejects.toThrow(
          'Invalid image dimensions',
        )

        expect(Image).not.toHaveBeenCalled()
        expect(document.createElement).not.toHaveBeenCalled()
      },
    )
  })

  describe('rectangle validation', () => {
    const invalidRectangles = [
      {
        name: 'zero width',
        rectangle: { ...rectangle, width: 0 },
      },
      {
        name: 'zero height',
        rectangle: { ...rectangle, height: 0 },
      },
      {
        name: 'negative width',
        rectangle: { ...rectangle, width: -1 },
      },
      {
        name: 'negative height',
        rectangle: { ...rectangle, height: -1 },
      },
      {
        name: 'NaN coordinate',
        rectangle: { ...rectangle, x: NaN },
      },
      {
        name: 'infinite coordinate',
        rectangle: { ...rectangle, y: Infinity },
      },
      {
        name: 'NaN dimension',
        rectangle: { ...rectangle, width: NaN },
      },
      {
        name: 'infinite dimension',
        rectangle: { ...rectangle, height: Infinity },
      },
    ]

    it.each(invalidRectangles)(
      'rejects a rectangle with $name',
      async ({ rectangle: invalidRectangle }) => {
        // Act & Assert
        await expect(exportImage(image, [invalidRectangle])).rejects.toThrow(
          'Invalid rectangle',
        )

        expect(Image).not.toHaveBeenCalled()
        expect(document.createElement).not.toHaveBeenCalled()
        expect(canvas.toBlob).not.toHaveBeenCalled()
      },
    )

    const outOfBoundsRectangles = [
      {
        name: 'left image boundary',
        rectangle: { ...rectangle, x: -1 },
      },
      {
        name: 'top image boundary',
        rectangle: { ...rectangle, y: -1 },
      },
      {
        name: 'right image boundary',
        rectangle: {
          ...rectangle,
          x: image.width - rectangle.width + 1,
        },
      },
      {
        name: 'bottom image boundary',
        rectangle: {
          ...rectangle,
          y: image.height - rectangle.height + 1,
        },
      },
      {
        name: 'fractional left image boundary',
        rectangle: { ...rectangle, x: -0.1 },
      },
      {
        name: 'fractional top image boundary',
        rectangle: { ...rectangle, y: -0.1 },
      },
      {
        name: 'fractional right image boundary',
        rectangle: {
          ...rectangle,
          x: image.width - rectangle.width + 0.1,
        },
      },
      {
        name: 'fractional bottom image boundary',
        rectangle: {
          ...rectangle,
          y: image.height - rectangle.height + 0.1,
        },
      },
    ]

    it.each(outOfBoundsRectangles)(
      'rejects a rectangle exceeding the $name',
      async ({ rectangle: invalidRectangle }) => {
        // Act & Assert
        await expect(exportImage(image, [invalidRectangle])).rejects.toThrow(
          'Rectangle is out of image bounds',
        )

        expect(Image).not.toHaveBeenCalled()
        expect(document.createElement).not.toHaveBeenCalled()
        expect(canvas.toBlob).not.toHaveBeenCalled()
      },
    )

    it('rejects the entire export if one rectangle is invalid', async () => {
      // Arrange
      const rectangles = [
        rectangle,
        { ...rectangle, x: -1 },
        { ...rectangle, x: 500 },
      ]

      // Act & Assert
      await expect(exportImage(image, rectangles)).rejects.toThrow(
        'Rectangle is out of image bounds',
      )

      expect(Image).not.toHaveBeenCalled()
      expect(context.drawImage).not.toHaveBeenCalled()
      expect(context.fillRect).not.toHaveBeenCalled()
      expect(canvas.toBlob).not.toHaveBeenCalled()
    })
  })

  describe('image decoding', () => {
    it('loads and decodes the source image', async () => {
      // Act
      await exportImage(image, [])

      // Assert
      expect(Image).toHaveBeenCalledTimes(1)
      expect(sourceImage.src).toBe(image.url)
      expect(sourceImage.decode).toHaveBeenCalledTimes(1)
    })

    it('rejects the export if image decoding fails', async () => {
      // Arrange
      const error = new Error('Image decoding failed')
      sourceImage.decode.mockRejectedValue(error)

      // Act & Assert
      await expect(exportImage(image, [])).rejects.toBe(error)

      expect(document.createElement).not.toHaveBeenCalled()
      expect(context.drawImage).not.toHaveBeenCalled()
      expect(canvas.toBlob).not.toHaveBeenCalled()
    })

    it.each([
      { dimension: 'width', property: 'naturalWidth' },
      { dimension: 'height', property: 'naturalHeight' },
    ] as const)(
      'rejects a decoded image with mismatching $dimension',
      async ({ property }) => {
        // Arrange
        sourceImage[property] -= 1

        // Act & Assert
        await expect(exportImage(image, [])).rejects.toThrow(
          'Image dimensions do not match',
        )

        expect(document.createElement).not.toHaveBeenCalled()
        expect(context.drawImage).not.toHaveBeenCalled()
        expect(canvas.toBlob).not.toHaveBeenCalled()
      },
    )
  })

  describe('canvas preparation', () => {
    it('creates a detached canvas with the original image dimensions', async () => {
      // Act
      await exportImage(image, [])

      // Assert
      expect(document.createElement).toHaveBeenCalledTimes(1)
      expect(document.createElement).toHaveBeenCalledWith('canvas')
      expect(canvas.width).toBe(image.width)
      expect(canvas.height).toBe(image.height)
      expect(canvas.isConnected).toBe(false)
    })

    it.each(['width', 'height'] as const)(
      'rejects a canvas with mismatching %s',
      async (dimension) => {
        // Arrange
        vi.spyOn(canvas, dimension, 'get').mockReturnValue(image[dimension] - 1)

        // Act & Assert
        await expect(exportImage(image, [])).rejects.toThrow(
          'Canvas dimensions do not match',
        )

        expect(canvas.getContext).not.toHaveBeenCalled()
        expect(context.drawImage).not.toHaveBeenCalled()
        expect(canvas.toBlob).not.toHaveBeenCalled()
      },
    )

    it('requests a 2D rendering context', async () => {
      // Act
      await exportImage(image, [])

      // Assert
      expect(canvas.getContext).toHaveBeenCalledTimes(1)
      expect(canvas.getContext).toHaveBeenCalledWith('2d')
    })

    it('rejects the export if the rendering context is unavailable', async () => {
      // Arrange
      vi.mocked(canvas.getContext).mockReturnValue(null)

      // Act & Assert
      await expect(exportImage(image, [])).rejects.toThrow(
        'Failed to get canvas context',
      )

      expect(context.drawImage).not.toHaveBeenCalled()
      expect(context.fillRect).not.toHaveBeenCalled()
      expect(canvas.toBlob).not.toHaveBeenCalled()
    })

    it('draws the source image without scaling', async () => {
      // Act
      await exportImage(image, [])

      // Assert
      expect(context.drawImage).toHaveBeenCalledTimes(1)
      expect(context.drawImage).toHaveBeenCalledWith(sourceImage, 0, 0)
    })

    it('rejects the export if drawing the source image fails', async () => {
      // Arrange
      const error = new Error('Failed to draw image')

      context.drawImage.mockImplementation(() => {
        throw error
      })

      // Act & Assert
      await expect(exportImage(image, [rectangle])).rejects.toBe(error)

      expect(context.fillRect).not.toHaveBeenCalled()
      expect(canvas.toBlob).not.toHaveBeenCalled()
    })
  })

  describe('canvas context loss', () => {
    it('rejects the export if the context is lost before drawing', async () => {
      // Arrange
      context.isContextLost = vi.fn().mockReturnValue(true)

      // Act & Assert
      await expect(exportImage(image, [rectangle])).rejects.toThrow(
        'Canvas context lost',
      )

      expect(context.isContextLost).toHaveBeenCalledTimes(1)
      expect(context.drawImage).not.toHaveBeenCalled()
      expect(context.fillRect).not.toHaveBeenCalled()
      expect(canvas.toBlob).not.toHaveBeenCalled()
    })

    it('rejects the export if the context is lost during drawing', async () => {
      // Arrange
      context.isContextLost = vi
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValue(true)

      // Act & Assert
      await expect(exportImage(image, [rectangle])).rejects.toThrow(
        'Canvas context lost',
      )

      expect(context.isContextLost).toHaveBeenCalledTimes(2)
      expect(context.drawImage).toHaveBeenCalledTimes(1)
      expect(context.fillRect).toHaveBeenCalledTimes(1)
      expect(canvas.toBlob).not.toHaveBeenCalled()
    })

    it('rejects the export if the context is lost before the toBlob callback completes', async () => {
      // Arrange
      context.isContextLost = vi
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(false)
        .mockReturnValue(true)

      vi.mocked(canvas.toBlob).mockImplementation((callback) => {
        queueMicrotask(() => callback(pngBlob))
      })

      // Act & Assert
      await expect(exportImage(image, [rectangle])).rejects.toThrow(
        'Canvas context lost',
      )

      expect(context.isContextLost).toHaveBeenCalledTimes(3)
      expect(context.drawImage).toHaveBeenCalledTimes(1)
      expect(context.fillRect).toHaveBeenCalledTimes(1)
      expect(canvas.toBlob).toHaveBeenCalledTimes(1)
    })

    it('exports the image if the context remains available', async () => {
      // Act
      const result = await exportImage(image, [rectangle])

      // Assert
      expect(context.isContextLost).toHaveBeenCalledTimes(3)
      expect(context.drawImage).toHaveBeenCalledTimes(1)
      expect(context.fillRect).toHaveBeenCalledTimes(1)
      expect(canvas.toBlob).toHaveBeenCalledTimes(1)
      expect(result).toBe(pngBlob)
    })

    it('exports the image if isContextLost is unavailable', async () => {
      // Arrange
      delete context.isContextLost

      // Act
      const result = await exportImage(image, [rectangle])

      // Assert
      expect(context.drawImage).toHaveBeenCalledTimes(1)
      expect(context.fillRect).toHaveBeenCalledTimes(1)
      expect(canvas.toBlob).toHaveBeenCalledTimes(1)
      expect(result).toBe(pngBlob)
    })
  })

  describe('redaction rendering', () => {
    it('exports an image without redaction rectangles', async () => {
      // Act
      const result = await exportImage(image, [])

      // Assert
      expect(context.drawImage).toHaveBeenCalledTimes(1)
      expect(context.fillRect).not.toHaveBeenCalled()
      expect(canvas.toBlob).toHaveBeenCalledTimes(1)
      expect(result).toBe(pngBlob)
    })

    it('draws a single redaction rectangle', async () => {
      // Act
      await exportImage(image, [rectangle])

      // Assert
      expect(context.fillRect).toHaveBeenCalledTimes(1)
      expect(context.fillRect).toHaveBeenCalledWith(100, 200, 300, 150)
    })

    it('uses opaque black when drawing redaction rectangles', async () => {
      // Arrange
      context.fillRect.mockImplementation(() => {
        expect(context.fillStyle).toBe('#000000')
      })

      // Act
      await exportImage(image, [rectangle])

      // Assert
      expect(context.fillRect).toHaveBeenCalledTimes(1)
    })

    it('draws multiple redaction rectangles', async () => {
      // Arrange
      const rectangles: Rectangle[] = [
        { x: 100, y: 200, width: 300, height: 150 },
        { x: 500, y: 600, width: 100, height: 200 },
        { x: 800, y: 900, width: 50, height: 75 },
      ]

      // Act
      await exportImage(image, rectangles)

      // Assert
      expect(context.fillRect).toHaveBeenCalledTimes(3)
      expect(context.fillRect).toHaveBeenNthCalledWith(1, 100, 200, 300, 150)
      expect(context.fillRect).toHaveBeenNthCalledWith(2, 500, 600, 100, 200)
      expect(context.fillRect).toHaveBeenNthCalledWith(3, 800, 900, 50, 75)
    })

    it('rounds fractional rectangles outward before drawing', async () => {
      // Arrange
      const fractionalRectangle: Rectangle = {
        x: 10.4,
        y: 20.7,
        width: 30.2,
        height: 40.1,
      }

      // Act
      await exportImage(image, [fractionalRectangle])

      // Assert
      expect(context.fillRect).toHaveBeenCalledTimes(1)
      expect(context.fillRect).toHaveBeenCalledWith(10, 20, 31, 41)
    })

    it('draws overlapping redaction rectangles', async () => {
      // Arrange
      const rectangles: Rectangle[] = [
        { x: 100, y: 100, width: 200, height: 200 },
        { x: 200, y: 200, width: 200, height: 200 },
      ]

      // Act
      await exportImage(image, rectangles)

      // Assert
      expect(context.fillRect).toHaveBeenCalledTimes(2)
      expect(context.fillRect).toHaveBeenNthCalledWith(1, 100, 100, 200, 200)
      expect(context.fillRect).toHaveBeenNthCalledWith(2, 200, 200, 200, 200)
    })

    it('allows a rectangle covering the entire image', async () => {
      // Arrange
      const fullImageRectangle: Rectangle = {
        x: 0,
        y: 0,
        width: image.width,
        height: image.height,
      }

      // Act
      await exportImage(image, [fullImageRectangle])

      // Assert
      expect(context.fillRect).toHaveBeenCalledWith(
        0,
        0,
        image.width,
        image.height,
      )
    })

    it('allows a fractional rectangle ending at the image boundaries', async () => {
      // Arrange
      const boundaryRectangle: Rectangle = {
        x: 1919.5,
        y: 1079.5,
        width: 0.5,
        height: 0.5,
      }

      // Act
      await exportImage(image, [boundaryRectangle])

      // Assert
      expect(context.fillRect).toHaveBeenCalledWith(1919, 1079, 1, 1)
    })

    it('draws the source image before redactions and exports afterward', async () => {
      // Arrange
      const rectangles = [rectangle, { ...rectangle, x: 500 }]

      // Act
      await exportImage(image, rectangles)

      // Assert
      const drawOrder = context.drawImage.mock.invocationCallOrder[0]
      const fillOrders = context.fillRect.mock.invocationCallOrder
      const exportOrder = vi.mocked(canvas.toBlob).mock.invocationCallOrder[0]

      expect(fillOrders).toHaveLength(2)

      for (const fillOrder of fillOrders) {
        expect(drawOrder).toBeLessThan(fillOrder)
        expect(fillOrder).toBeLessThan(exportOrder)
      }
    })

    it('rejects the entire export if drawing a redaction fails', async () => {
      // Arrange
      const error = new Error('Failed to draw rectangle')

      context.fillRect
        .mockImplementationOnce(() => undefined)
        .mockImplementationOnce(() => {
          throw error
        })

      const rectangles = [rectangle, { ...rectangle, x: 500 }]

      // Act & Assert
      await expect(exportImage(image, rectangles)).rejects.toBe(error)

      expect(context.fillRect).toHaveBeenCalledTimes(2)
      expect(canvas.toBlob).not.toHaveBeenCalled()
    })

    it('does not modify the original image or rectangles', async () => {
      // Arrange
      const originalImage = { ...image }

      const rectangles: Rectangle[] = [
        { x: 10.4, y: 20.7, width: 30.2, height: 40.1 },
        { ...rectangle },
      ]

      const originalRectangles = rectangles.map((rect) => ({ ...rect }))

      // Act
      await exportImage(image, rectangles)

      // Assert
      expect(image).toEqual(originalImage)
      expect(rectangles).toEqual(originalRectangles)
    })

    it('snapshots redaction rectangles before asynchronous processing', async () => {
      // Arrange
      const rectangles = [{ ...rectangle }]

      // Act
      const exportPromise = exportImage(image, rectangles)

      rectangles[0].x = 500
      rectangles.push({ ...rectangle, x: 800 })

      await exportPromise

      // Assert
      expect(context.fillRect).toHaveBeenCalledTimes(1)
      expect(context.fillRect).toHaveBeenCalledWith(100, 200, 300, 150)
    })
  })

  describe('PNG export', () => {
    it('requests PNG encoding and returns the generated blob', async () => {
      // Act
      const result = await exportImage(image, [rectangle])

      // Assert
      expect(canvas.toBlob).toHaveBeenCalledTimes(1)
      expect(canvas.toBlob).toHaveBeenCalledWith(
        expect.any(Function),
        'image/png',
      )

      expect(result).toBe(pngBlob)
      expect(result.type).toBe('image/png')
      expect(result.size).toBeGreaterThan(0)
    })

    it.each([
      {
        name: 'null',
        blob: null,
      },
      {
        name: 'an empty PNG blob',
        blob: new Blob([], { type: 'image/png' }),
      },
      {
        name: 'a JPEG blob',
        blob: new Blob(['mock JPEG data'], { type: 'image/jpeg' }),
      },
      {
        name: 'a blob without a MIME type',
        blob: new Blob(['mock data']),
      },
    ])('rejects the export if toBlob returns $name', async ({ blob }) => {
      // Arrange
      vi.mocked(canvas.toBlob).mockImplementation((callback) => {
        callback(blob)
      })

      // Act & Assert
      await expect(exportImage(image, [])).rejects.toThrow(
        'Failed to export image',
      )
    })

    it('rejects the export if toBlob throws an exception', async () => {
      // Arrange
      const error = new Error('Canvas encoding failed')

      vi.mocked(canvas.toBlob).mockImplementation(() => {
        throw error
      })

      // Act & Assert
      await expect(exportImage(image, [])).rejects.toBe(error)
    })

    it('waits for the asynchronous toBlob callback', async () => {
      // Arrange
      vi.mocked(canvas.toBlob).mockImplementation((callback) => {
        queueMicrotask(() => callback(pngBlob))
      })

      // Act
      const result = await exportImage(image, [rectangle])

      // Assert
      expect(result).toBe(pngBlob)
      expect(canvas.toBlob).toHaveBeenCalledTimes(1)
    })
  })
})
