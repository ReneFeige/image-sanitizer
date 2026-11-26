import { describe, expect, it } from 'vitest'
import { clampPoint, createRectangle, toImagePoint } from './geometry'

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
