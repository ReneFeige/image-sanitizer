import { describe, expect, it } from 'vitest'
import {
  clampPoint,
  createRectangle,
  moveRectangle,
  toImagePoint,
  isPointInRectangle,
  toPixelRectangle,
  type Rectangle,
} from './geometry'

const originalSize = { width: 1920, height: 1080 }
const halfSize = { width: 960, height: 540 }
const defaultPoint = { x: 100, y: 200 }

const invalidPoints = [
  { name: 'NaN x', x: NaN, y: 200 },
  { name: 'NaN y', x: 100, y: NaN },
  { name: 'infinite x', x: Infinity, y: 200 },
  { name: 'infinite y', x: 100, y: Infinity },
  { name: 'negative infinite x', x: -Infinity, y: 200 },
  { name: 'negative infinite y', x: 100, y: -Infinity },
]

const invalidSizes = [
  { name: 'zero width', width: 0, height: 1080 },
  { name: 'zero height', width: 1920, height: 0 },
  { name: 'negative width', width: -1920, height: 1080 },
  { name: 'negative height', width: 1920, height: -1080 },
  { name: 'NaN width', width: NaN, height: 1080 },
  { name: 'NaN height', width: 1920, height: NaN },
  { name: 'infinite width', width: Infinity, height: 1080 },
  { name: 'infinite height', width: 1920, height: Infinity },
  { name: 'negative infinite width', width: -Infinity, height: 1080 },
  { name: 'negative infinite height', width: 1920, height: -Infinity },
]

describe('toImagePoint', () => {
  describe('coordinate conversion', () => {
    it.each([
      {
        name: 'returns unchanged coordinates when sizes are equal',
        point: defaultPoint,
        displayedSize: originalSize,
        imageSize: originalSize,
        expected: { x: 100, y: 200 },
      },
      {
        name: 'scales coordinates when image is larger than display',
        point: { x: 240, y: 120 },
        displayedSize: halfSize,
        imageSize: originalSize,
        expected: { x: 480, y: 240 },
      },
      {
        name: 'scales coordinates when image is smaller than display',
        point: { x: 480, y: 240 },
        displayedSize: originalSize,
        imageSize: halfSize,
        expected: { x: 240, y: 120 },
      },
      {
        name: 'preserves the origin',
        point: { x: 0, y: 0 },
        displayedSize: halfSize,
        imageSize: originalSize,
        expected: { x: 0, y: 0 },
      },
      {
        name: 'converts the bottom-right corner correctly',
        point: { x: 960, y: 540 },
        displayedSize: halfSize,
        imageSize: originalSize,
        expected: { x: 1920, y: 1080 },
      },
      {
        name: 'handles different horizontal and vertical scale factors',
        point: { x: 100, y: 100 },
        displayedSize: { width: 400, height: 300 },
        imageSize: { width: 800, height: 900 },
        expected: { x: 200, y: 300 },
      },
      {
        name: 'preserves fractional coordinates',
        point: { x: 1, y: 1 },
        displayedSize: { width: 400, height: 400 },
        imageSize: { width: 600, height: 600 },
        expected: { x: 1.5, y: 1.5 },
      },
      {
        name: 'does not clamp coordinates outside the image',
        point: { x: -10, y: 600 },
        displayedSize: halfSize,
        imageSize: originalSize,
        expected: { x: -20, y: 1200 },
      },
    ])('$name', ({ point, displayedSize, imageSize, expected }) => {
      // Act
      const result = toImagePoint(point, displayedSize, imageSize)

      // Assert
      expect(result).toEqual(expected)
    })
  })

  describe('size validation', () => {
    it.each(invalidSizes)(
      'rejects displayed size with $name',
      ({ width, height }) => {
        // Arrange
        const displayedSize = { width, height }

        // Act & Assert
        expect(() =>
          toImagePoint(defaultPoint, displayedSize, originalSize),
        ).toThrow('Invalid displayed size')
      },
    )

    it.each(invalidSizes)(
      'rejects image size with $name',
      ({ width, height }) => {
        // Arrange
        const imageSize = { width, height }

        // Act & Assert
        expect(() =>
          toImagePoint(defaultPoint, originalSize, imageSize),
        ).toThrow('Invalid image size')
      },
    )
  })

  describe('point validation', () => {
    it.each(invalidPoints)('rejects point with $name', ({ x, y }) => {
      // Arrange
      const point = { x, y }

      // Act & Assert
      expect(() => toImagePoint(point, originalSize, originalSize)).toThrow(
        'Invalid point',
      )
    })
  })
})

describe('clampPoint', () => {
  describe('coordinate clamping', () => {
    it.each([
      {
        name: 'preserves coordinates inside the image',
        point: defaultPoint,
        expected: { x: 100, y: 200 },
      },
      {
        name: 'preserves the top-left corner',
        point: { x: 0, y: 0 },
        expected: { x: 0, y: 0 },
      },
      {
        name: 'preserves the bottom-right corner',
        point: { x: 1920, y: 1080 },
        expected: { x: 1920, y: 1080 },
      },
      {
        name: 'clamps points beyond the left edge',
        point: { x: -50, y: 200 },
        expected: { x: 0, y: 200 },
      },
      {
        name: 'clamps points beyond the right edge',
        point: { x: 2000, y: 200 },
        expected: { x: 1920, y: 200 },
      },
      {
        name: 'clamps points beyond the top edge',
        point: { x: 100, y: -50 },
        expected: { x: 100, y: 0 },
      },
      {
        name: 'clamps points beyond the bottom edge',
        point: { x: 100, y: 1200 },
        expected: { x: 100, y: 1080 },
      },
      {
        name: 'clamps both coordinates when outside the image',
        point: { x: -50, y: 1200 },
        expected: { x: 0, y: 1080 },
      },
      {
        name: 'preserves fractional coordinates',
        point: { x: 100.5, y: 200.75 },
        expected: { x: 100.5, y: 200.75 },
      },
    ])('$name', ({ point, expected }) => {
      // Act
      const result = clampPoint(point, originalSize)

      // Assert
      expect(result).toEqual(expected)
    })
  })

  describe('size validation', () => {
    it.each(invalidSizes)(
      'rejects image size with $name',
      ({ width, height }) => {
        // Arrange
        const imageSize = { width, height }

        // Act & Assert
        expect(() => clampPoint(defaultPoint, imageSize)).toThrow(
          'Invalid image size',
        )
      },
    )
  })

  describe('point validation', () => {
    it.each(invalidPoints)('rejects point with $name', ({ x, y }) => {
      // Arrange
      const point = { x, y }

      // Act & Assert
      expect(() => clampPoint(point, originalSize)).toThrow('Invalid point')
    })
  })
})

describe('createRectangle', () => {
  describe('rectangle creation', () => {
    const expectedRectangle = {
      x: 100,
      y: 200,
      width: 300,
      height: 150,
    }

    it.each([
      {
        name: 'creates a rectangle when dragging down-right',
        startPoint: { x: 100, y: 200 },
        endPoint: { x: 400, y: 350 },
        expected: expectedRectangle,
      },
      {
        name: 'creates a rectangle when dragging down-left',
        startPoint: { x: 400, y: 200 },
        endPoint: { x: 100, y: 350 },
        expected: expectedRectangle,
      },
      {
        name: 'creates a rectangle when dragging up-right',
        startPoint: { x: 100, y: 350 },
        endPoint: { x: 400, y: 200 },
        expected: expectedRectangle,
      },
      {
        name: 'creates a rectangle when dragging up-left',
        startPoint: { x: 400, y: 350 },
        endPoint: { x: 100, y: 200 },
        expected: expectedRectangle,
      },
      {
        name: 'creates a zero-sized rectangle from identical points',
        startPoint: { x: 100, y: 200 },
        endPoint: { x: 100, y: 200 },
        expected: {
          x: 100,
          y: 200,
          width: 0,
          height: 0,
        },
      },
      {
        name: 'creates a rectangle with zero height',
        startPoint: { x: 100, y: 200 },
        endPoint: { x: 400, y: 200 },
        expected: {
          x: 100,
          y: 200,
          width: 300,
          height: 0,
        },
      },
      {
        name: 'creates a rectangle with zero width',
        startPoint: { x: 100, y: 200 },
        endPoint: { x: 100, y: 350 },
        expected: {
          x: 100,
          y: 200,
          width: 0,
          height: 150,
        },
      },
      {
        name: 'preserves fractional coordinates and dimensions',
        startPoint: { x: 10.5, y: 20.25 },
        endPoint: { x: 30.75, y: 40.5 },
        expected: {
          x: 10.5,
          y: 20.25,
          width: 20.25,
          height: 20.25,
        },
      },
      {
        name: 'handles negative coordinates',
        startPoint: { x: -100, y: -50 },
        endPoint: { x: 100, y: 50 },
        expected: {
          x: -100,
          y: -50,
          width: 200,
          height: 100,
        },
      },
    ])('$name', ({ startPoint, endPoint, expected }) => {
      // Act
      const result = createRectangle(startPoint, endPoint)

      // Assert
      expect(result).toEqual(expected)
    })
  })

  describe('point validation', () => {
    it.each(invalidPoints)('rejects start point with $name', ({ x, y }) => {
      // Arrange
      const startPoint = { x, y }

      // Act & Assert
      expect(() => createRectangle(startPoint, defaultPoint)).toThrow(
        'Invalid point',
      )
    })

    it.each(invalidPoints)('rejects end point with $name', ({ x, y }) => {
      // Arrange
      const endPoint = { x, y }

      // Act & Assert
      expect(() => createRectangle(defaultPoint, endPoint)).toThrow(
        'Invalid point',
      )
    })
  })

  it('does not mutate the input points', () => {
    // Arrange
    const startPoint = { x: 400, y: 350 }
    const endPoint = { x: 100, y: 200 }

    // Act
    createRectangle(startPoint, endPoint)

    // Assert
    expect(startPoint).toEqual({ x: 400, y: 350 })
    expect(endPoint).toEqual({ x: 100, y: 200 })
  })
})

describe('moveRectangle', () => {
  const rectangle = {
    x: 100,
    y: 200,
    width: 300,
    height: 150,
  }

  describe('movement', () => {
    it.each([
      {
        name: 'moves the rectangle to the right',
        delta: { x: 50, y: 0 },
        expected: { x: 150, y: 200, width: 300, height: 150 },
      },
      {
        name: 'moves the rectangle to the left',
        delta: { x: -50, y: 0 },
        expected: { x: 50, y: 200, width: 300, height: 150 },
      },
      {
        name: 'moves the rectangle down',
        delta: { x: 0, y: 50 },
        expected: { x: 100, y: 250, width: 300, height: 150 },
      },
      {
        name: 'moves the rectangle up',
        delta: { x: 0, y: -50 },
        expected: { x: 100, y: 150, width: 300, height: 150 },
      },
      {
        name: 'moves the rectangle diagonally',
        delta: { x: 50, y: -50 },
        expected: { x: 150, y: 150, width: 300, height: 150 },
      },
      {
        name: 'does not move the rectangle when delta is zero',
        delta: { x: 0, y: 0 },
        expected: { x: 100, y: 200, width: 300, height: 150 },
      },
      {
        name: 'preserves fractional coordinates',
        delta: { x: 10.5, y: -20.25 },
        expected: { x: 110.5, y: 179.75, width: 300, height: 150 },
      },
    ])('$name', ({ delta, expected }) => {
      // Act
      const result = moveRectangle(rectangle, delta, originalSize)

      // Assert
      expect(result).toEqual(expected)
    })
  })

  describe('boundary clamping', () => {
    it.each([
      {
        name: 'clamps the rectangle to the left boundary',
        delta: { x: -200, y: 0 },
        expected: { x: 0, y: 200, width: 300, height: 150 },
      },
      {
        name: 'clamps the rectangle to the top boundary',
        delta: { x: 0, y: -300 },
        expected: { x: 100, y: 0, width: 300, height: 150 },
      },
      {
        name: 'clamps the rectangle to the right boundary',
        delta: { x: 2000, y: 0 },
        expected: { x: 1620, y: 200, width: 300, height: 150 },
      },
      {
        name: 'clamps the rectangle to the bottom boundary',
        delta: { x: 0, y: 1000 },
        expected: { x: 100, y: 930, width: 300, height: 150 },
      },
      {
        name: 'clamps the rectangle to the top-left corner',
        delta: { x: -200, y: -300 },
        expected: { x: 0, y: 0, width: 300, height: 150 },
      },
      {
        name: 'clamps the rectangle to the bottom-right corner',
        delta: { x: 2000, y: 1000 },
        expected: { x: 1620, y: 930, width: 300, height: 150 },
      },
      {
        name: 'allows the rectangle to reach the exact right boundary',
        delta: { x: 1520, y: 0 },
        expected: { x: 1620, y: 200, width: 300, height: 150 },
      },
      {
        name: 'allows the rectangle to reach the exact bottom boundary',
        delta: { x: 0, y: 730 },
        expected: { x: 100, y: 930, width: 300, height: 150 },
      },
    ])('$name', ({ delta, expected }) => {
      // Act
      const result = moveRectangle(rectangle, delta, originalSize)

      // Assert
      expect(result).toEqual(expected)
    })

    it('corrects a rectangle positioned outside the image', () => {
      // Arrange
      const outsideRectangle = {
        ...rectangle,
        x: -100,
        y: 1000,
      }

      const delta = { x: 0, y: 0 }

      // Act
      const result = moveRectangle(outsideRectangle, delta, originalSize)

      // Assert
      expect(result).toEqual({
        x: 0,
        y: 930,
        width: 300,
        height: 150,
      })
    })
  })

  describe('special rectangle dimensions', () => {
    it.each([
      {
        name: 'allows vertical movement of a full-width rectangle',
        input: { x: 0, y: 200, width: 1920, height: 150 },
        expected: { x: 0, y: 250, width: 1920, height: 150 },
      },
      {
        name: 'allows horizontal movement of a full-height rectangle',
        input: { x: 100, y: 0, width: 300, height: 1080 },
        expected: { x: 150, y: 0, width: 300, height: 1080 },
      },
      {
        name: 'prevents movement of a full-image rectangle',
        input: { x: 0, y: 0, width: 1920, height: 1080 },
        expected: { x: 0, y: 0, width: 1920, height: 1080 },
      },
    ])('$name', ({ input, expected }) => {
      // Arrange
      const delta = { x: 50, y: 50 }

      // Act
      const result = moveRectangle(input, delta, originalSize)

      // Assert
      expect(result).toEqual(expected)
    })

    it('preserves fractional rectangle dimensions', () => {
      // Arrange
      const fractionalRectangle = {
        x: 100.25,
        y: 200.5,
        width: 300.5,
        height: 150.25,
      }

      const delta = { x: 10.5, y: -20.25 }

      // Act
      const result = moveRectangle(fractionalRectangle, delta, originalSize)

      // Assert
      expect(result).toEqual({
        x: 110.75,
        y: 180.25,
        width: 300.5,
        height: 150.25,
      })
    })
  })

  describe('validation', () => {
    const delta = { x: 10, y: 10 }

    it.each(invalidPoints)('rejects delta with $name', ({ x, y }) => {
      // Arrange
      const invalidDelta = { x, y }

      // Act & Assert
      expect(() =>
        moveRectangle(rectangle, invalidDelta, originalSize),
      ).toThrow('Invalid delta')
    })

    it.each(invalidSizes)(
      'rejects image size with $name',
      ({ width, height }) => {
        // Arrange
        const invalidImageSize = { width, height }

        // Act & Assert
        expect(() => moveRectangle(rectangle, delta, invalidImageSize)).toThrow(
          'Invalid image size',
        )
      },
    )

    it.each(invalidPoints)(
      'rejects rectangle position with $name',
      ({ x, y }) => {
        // Arrange
        const invalidRectangle = {
          ...rectangle,
          x,
          y,
        }

        // Act & Assert
        expect(() =>
          moveRectangle(invalidRectangle, delta, originalSize),
        ).toThrow('Invalid rectangle')
      },
    )

    it.each(invalidSizes)(
      'rejects rectangle size with $name',
      ({ width, height }) => {
        // Arrange
        const invalidRectangle = {
          ...rectangle,
          width,
          height,
        }

        // Act & Assert
        expect(() =>
          moveRectangle(invalidRectangle, delta, originalSize),
        ).toThrow('Invalid rectangle')
      },
    )

    it.each([
      {
        name: 'width exceeding the image width',
        width: 1921,
        height: 150,
      },
      {
        name: 'height exceeding the image height',
        width: 300,
        height: 1081,
      },
      {
        name: 'both dimensions exceeding the image dimensions',
        width: 1921,
        height: 1081,
      },
    ])('rejects rectangle with $name', ({ width, height }) => {
      // Arrange
      const oversizedRectangle = {
        ...rectangle,
        width,
        height,
      }

      // Act & Assert
      expect(() =>
        moveRectangle(oversizedRectangle, delta, originalSize),
      ).toThrow('Rectangle exceeds image dimensions')
    })
  })

  describe('immutability', () => {
    it('returns a new rectangle without modifying the original', () => {
      // Arrange
      const originalRectangle = {
        x: 100,
        y: 200,
        width: 300,
        height: 150,
      }

      const delta = { x: 50, y: -50 }

      // Act
      const result = moveRectangle(originalRectangle, delta, originalSize)

      // Assert
      expect(originalRectangle).toEqual({
        x: 100,
        y: 200,
        width: 300,
        height: 150,
      })

      expect(result).toEqual({
        x: 150,
        y: 150,
        width: 300,
        height: 150,
      })

      expect(result).not.toBe(originalRectangle)
    })
  })

  describe('isPointInRectangle', () => {
    const rectangle = {
      x: 100,
      y: 200,
      width: 300,
      height: 150,
    }

    describe('point containment', () => {
      it.each([
        {
          name: 'returns true for a point inside the rectangle',
          point: { x: 250, y: 275 },
          expected: true,
        },
        {
          name: 'returns true for a point on the left boundary',
          point: { x: 100, y: 275 },
          expected: true,
        },
        {
          name: 'returns true for a point on the right boundary',
          point: { x: 400, y: 275 },
          expected: true,
        },
        {
          name: 'returns true for a point on the top boundary',
          point: { x: 250, y: 200 },
          expected: true,
        },
        {
          name: 'returns true for a point on the bottom boundary',
          point: { x: 250, y: 350 },
          expected: true,
        },
        {
          name: 'returns true for a point on the top-left corner',
          point: { x: 100, y: 200 },
          expected: true,
        },
        {
          name: 'returns true for a point on the top-right corner',
          point: { x: 400, y: 200 },
          expected: true,
        },
        {
          name: 'returns true for a point on the bottom-left corner',
          point: { x: 100, y: 350 },
          expected: true,
        },
        {
          name: 'returns true for a point on the bottom-right corner',
          point: { x: 400, y: 350 },
          expected: true,
        },
        {
          name: 'returns false for a point outside the left boundary',
          point: { x: 99, y: 275 },
          expected: false,
        },
        {
          name: 'returns false for a point outside the right boundary',
          point: { x: 401, y: 275 },
          expected: false,
        },
        {
          name: 'returns false for a point outside the top boundary',
          point: { x: 250, y: 199 },
          expected: false,
        },
        {
          name: 'returns false for a point outside the bottom boundary',
          point: { x: 250, y: 351 },
          expected: false,
        },
        {
          name: 'returns false for a point outside the top-left corner',
          point: { x: 99, y: 199 },
          expected: false,
        },
        {
          name: 'returns false for a point outside the top-right corner',
          point: { x: 401, y: 199 },
          expected: false,
        },
        {
          name: 'returns false for a point outside the bottom-left corner',
          point: { x: 99, y: 351 },
          expected: false,
        },
        {
          name: 'returns false for a point outside the bottom-right corner',
          point: { x: 401, y: 351 },
          expected: false,
        },
      ])('$name', ({ point, expected }) => {
        // Act
        const result = isPointInRectangle(point, rectangle)

        // Assert
        expect(result).toBe(expected)
      })
    })

    describe('special coordinates', () => {
      it.each([
        {
          name: 'returns true for a fractional point inside the rectangle',
          inputRectangle: rectangle,
          point: { x: 100.25, y: 200.5 },
          expected: true,
        },
        {
          name: 'returns false for a fractional point outside the rectangle',
          inputRectangle: rectangle,
          point: { x: 99.99, y: 275 },
          expected: false,
        },
        {
          name: 'includes the boundary of a fractional rectangle',
          inputRectangle: {
            x: 100.5,
            y: 200.25,
            width: 300.25,
            height: 150.5,
          },
          point: { x: 400.75, y: 350.75 },
          expected: true,
        },
        {
          name: 'excludes a point outside a fractional rectangle',
          inputRectangle: {
            x: 100.5,
            y: 200.25,
            width: 300.25,
            height: 150.5,
          },
          point: { x: 400.76, y: 350.75 },
          expected: false,
        },
        {
          name: 'returns true for a negative point inside the rectangle',
          inputRectangle: {
            x: -100,
            y: -200,
            width: 300,
            height: 150,
          },
          point: { x: -50, y: -100 },
          expected: true,
        },
        {
          name: 'returns false for a negative point outside the rectangle',
          inputRectangle: {
            x: -100,
            y: -200,
            width: 300,
            height: 150,
          },
          point: { x: -101, y: -100 },
          expected: false,
        },
      ])('$name', ({ inputRectangle, point, expected }) => {
        // Act
        const result = isPointInRectangle(point, inputRectangle)

        // Assert
        expect(result).toBe(expected)
      })
    })

    describe('validation', () => {
      const point = { x: 250, y: 275 }

      it.each(invalidPoints)('rejects point with $name', ({ x, y }) => {
        // Arrange
        const invalidPoint = { x, y }

        // Act & Assert
        expect(() => isPointInRectangle(invalidPoint, rectangle)).toThrow(
          'Invalid point',
        )
      })

      it.each(invalidPoints)(
        'rejects rectangle position with $name',
        ({ x, y }) => {
          // Arrange
          const invalidRectangle = {
            ...rectangle,
            x,
            y,
          }

          // Act & Assert
          expect(() => isPointInRectangle(point, invalidRectangle)).toThrow(
            'Invalid rectangle',
          )
        },
      )

      it.each(invalidSizes)(
        'rejects rectangle size with $name',
        ({ width, height }) => {
          // Arrange
          const invalidRectangle = {
            ...rectangle,
            width,
            height,
          }

          // Act & Assert
          expect(() => isPointInRectangle(point, invalidRectangle)).toThrow(
            'Invalid rectangle',
          )
        },
      )
    })

    describe('immutability', () => {
      it('does not modify the original point or rectangle', () => {
        // Arrange
        const originalPoint = {
          x: 250,
          y: 275,
        }

        const originalRectangle = {
          x: 100,
          y: 200,
          width: 300,
          height: 150,
        }

        // Act
        const result = isPointInRectangle(originalPoint, originalRectangle)

        // Assert
        expect(result).toBe(true)

        expect(originalPoint).toEqual({
          x: 250,
          y: 275,
        })

        expect(originalRectangle).toEqual({
          x: 100,
          y: 200,
          width: 300,
          height: 150,
        })
      })
    })
  })
})

describe('toPixelRectangle', () => {
  it.each([
    {
      name: 'integer coordinates and dimensions',
      rectangle: { x: 10, y: 20, width: 30, height: 40 },
      expected: { x: 10, y: 20, width: 30, height: 40 },
    },
    {
      name: 'rectangle at the origin',
      rectangle: { x: 0, y: 0, width: 10, height: 20 },
      expected: { x: 0, y: 0, width: 10, height: 20 },
    },
    {
      name: 'fractional coordinates',
      rectangle: { x: 1.4, y: 2.6, width: 3, height: 4 },
      expected: { x: 1, y: 2, width: 4, height: 5 },
    },
    {
      name: 'fractional dimensions',
      rectangle: { x: 1, y: 2, width: 3.4, height: 4.6 },
      expected: { x: 1, y: 2, width: 4, height: 5 },
    },
    {
      name: 'fractional coordinates and dimensions',
      rectangle: { x: 1.4, y: 1.6, width: 3.2, height: 2.8 },
      expected: { x: 1, y: 1, width: 4, height: 4 },
    },
    {
      name: 'integer right and bottom boundaries',
      rectangle: { x: 1.5, y: 2.5, width: 3.5, height: 4.5 },
      expected: { x: 1, y: 2, width: 4, height: 5 },
    },
    {
      name: 'small rectangle within a single pixel',
      rectangle: { x: 1.2, y: 2.2, width: 0.1, height: 0.1 },
      expected: { x: 1, y: 2, width: 1, height: 1 },
    },
    {
      name: 'small rectangle crossing pixel boundaries',
      rectangle: { x: 1.9, y: 2.9, width: 0.2, height: 0.2 },
      expected: { x: 1, y: 2, width: 2, height: 2 },
    },
    {
      name: 'negative coordinates',
      rectangle: { x: -2.2, y: -1.6, width: 3.6, height: 2.4 },
      expected: { x: -3, y: -2, width: 5, height: 3 },
    },
    {
      name: 'rectangle entirely within negative coordinates',
      rectangle: { x: -5.5, y: -6.5, width: 2, height: 3 },
      expected: { x: -6, y: -7, width: 3, height: 4 },
    },
  ])('rounds outward for $name', ({ rectangle, expected }) => {
    // Act
    const result = toPixelRectangle(rectangle)

    // Assert
    expect(result).toEqual(expected)
  })

  it.each(invalidPoints)('throws for invalid coordinates: %o', (point) => {
    // Arrange
    const rectangle: Rectangle = {
      ...point,
      width: 10,
      height: 20,
    }

    // Act & Assert
    expect(() => toPixelRectangle(rectangle)).toThrow('Invalid rectangle')
  })

  it.each(invalidSizes)('throws for invalid dimensions: %o', (size) => {
    // Arrange
    const rectangle: Rectangle = {
      x: 10,
      y: 20,
      ...size,
    }

    // Act & Assert
    expect(() => toPixelRectangle(rectangle)).toThrow('Invalid rectangle')
  })

  it.each([
    {
      name: 'overflow of the right boundary',
      rectangle: {
        x: Number.MAX_VALUE,
        y: 20,
        width: Number.MAX_VALUE,
        height: 40,
      },
    },
    {
      name: 'overflow of the bottom boundary',
      rectangle: {
        x: 10,
        y: Number.MAX_VALUE,
        width: 30,
        height: Number.MAX_VALUE,
      },
    },
    {
      name: 'width becomes zero due to floating-point precision loss',
      rectangle: {
        x: 1,
        y: 20,
        width: Number.EPSILON / 2,
        height: 40,
      },
    },
    {
      name: 'height becomes zero due to floating-point precision loss',
      rectangle: {
        x: 10,
        y: 1,
        width: 30,
        height: Number.EPSILON / 2,
      },
    },
  ])('throws for $name', ({ rectangle }) => {
    // Act & Assert
    expect(() => toPixelRectangle(rectangle)).toThrow(
      'Invalid calculated pixel rectangle',
    )
  })

  it('does not modify the original rectangle', () => {
    // Arrange
    const rectangle: Rectangle = {
      x: 1.4,
      y: 1.6,
      width: 3.2,
      height: 2.8,
    }
    const originalRectangle = { ...rectangle }

    // Act
    toPixelRectangle(rectangle)

    // Assert
    expect(rectangle).toEqual(originalRectangle)
  })

  it('returns a new object even if no rounding is required', () => {
    // Arrange
    const rectangle: Rectangle = {
      x: 10,
      y: 20,
      width: 30,
      height: 40,
    }

    // Act
    const result = toPixelRectangle(rectangle)

    // Assert
    expect(result).toEqual(rectangle)
    expect(result).not.toBe(rectangle)
  })
})
