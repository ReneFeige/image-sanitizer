import { describe, expect, it } from 'vitest'
import { toImagePoint } from './geometry'

describe('toImagePoint', () => {
  const originalSize = { width: 1920, height: 1080 }
  const halfSize = { width: 960, height: 540 }
  const defaultPoint = { x: 100, y: 200 }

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
})
