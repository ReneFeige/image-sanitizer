import type { LoadedImage } from './loadImage'
import { toPixelRectangle, type Rectangle, type Size } from './geometry'

export async function exportImage(
  image: LoadedImage,
  rectangles: readonly Rectangle[],
): Promise<Blob> {
  if (
    !Number.isSafeInteger(image.width) ||
    !Number.isSafeInteger(image.height) ||
    image.width <= 0 ||
    image.height <= 0
  ) {
    throw new Error('Invalid image dimensions')
  }

  // Snapshot and validate all redactions before asynchronous processing.
  const pixelRectangles = rectangles.map((rectangle) => {
    // Round outward to ensure that every partially covered pixel is redacted.
    const pixelRectangle = toPixelRectangle(rectangle)

    if (
      !isRectangleWithinImage(rectangle, image) ||
      !isRectangleWithinImage(pixelRectangle, image)
    ) {
      throw new Error('Rectangle is out of image bounds')
    }

    return pixelRectangle
  })

  const sourceImage = new Image()
  sourceImage.src = image.url
  await sourceImage.decode()

  if (
    sourceImage.naturalWidth !== image.width ||
    sourceImage.naturalHeight !== image.height
  ) {
    throw new Error('Image dimensions do not match')
  }

  // Use a detached canvas to preserve the original image and its resolution.
  const canvas = document.createElement('canvas')

  canvas.width = image.width
  canvas.height = image.height

  if (canvas.width !== image.width || canvas.height !== image.height) {
    throw new Error('Canvas dimensions do not match')
  }

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Failed to get canvas context')
  }

  if (isCanvasContextLost(context)) {
    throw new Error('Canvas context lost')
  }

  context.drawImage(sourceImage, 0, 0)

  // Permanently overwrite the affected pixels with opaque black.
  context.fillStyle = '#000000'

  for (const rect of pixelRectangles) {
    context.fillRect(rect.x, rect.y, rect.width, rect.height)
  }

  if (isCanvasContextLost(context)) {
    throw new Error('Canvas context lost')
  }

  // Wrap the callback-based Canvas API in a Promise.
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (isCanvasContextLost(context)) {
        reject(new Error('Canvas context lost'))
        return
      }

      if (blob && blob.size > 0 && blob.type === 'image/png') {
        resolve(blob)
      } else {
        reject(new Error('Failed to export image'))
      }
    }, 'image/png')
  })
}

function isRectangleWithinImage(
  rectangle: Rectangle,
  imageSize: Size,
): boolean {
  return (
    rectangle.x >= 0 &&
    rectangle.y >= 0 &&
    rectangle.x + rectangle.width <= imageSize.width &&
    rectangle.y + rectangle.height <= imageSize.height
  )
}

function isCanvasContextLost(context: CanvasRenderingContext2D): boolean {
  return typeof context.isContextLost === 'function' && context.isContextLost()
}
