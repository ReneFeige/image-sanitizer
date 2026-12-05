import { exportImage } from '../../../src/utils/exportImage'
import type { Rectangle } from '../../../src/utils/geometry'

export type DecodedImage = {
  width: number
  height: number
  pixels: number[]
}

export async function createTestImage(
  width: number,
  height: number,
  blue = 180,
): Promise<Blob> {
  const canvas = document.createElement('canvas')

  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Failed to get test canvas context')
  }

  const imageData = context.createImageData(width, height)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4

      imageData.data[index] = 40 + x * 10
      imageData.data[index + 1] = 60 + y * 12
      imageData.data[index + 2] = blue
      imageData.data[index + 3] = 255
    }
  }

  context.putImageData(imageData, 0, 0)

  return canvasToPng(canvas)
}

export async function readImagePixels(blob: Blob): Promise<DecodedImage> {
  const url = URL.createObjectURL(blob)

  try {
    const image = new Image()

    image.src = url
    await image.decode()

    const canvas = document.createElement('canvas')

    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error('Failed to get test canvas context')
    }

    context.drawImage(image, 0, 0)

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height)

    return {
      width: canvas.width,
      height: canvas.height,
      pixels: Array.from(imageData.data),
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to create test PNG'))
        return
      }

      resolve(blob)
    }, 'image/png')
  })
}

export async function exportTestImage(
  sourceBlob: Blob,
  width: number,
  height: number,
  rectangles: readonly Rectangle[],
): Promise<Blob> {
  const sourceUrl = URL.createObjectURL(sourceBlob)

  try {
    return await exportImage(
      {
        url: sourceUrl,
        width,
        height,
      },
      rectangles,
    )
  } finally {
    URL.revokeObjectURL(sourceUrl)
  }
}

/**
 * Reads PNG chunk types and performs basic structural validation.
 * Does not validate CRC checksums or individual chunk contents.
 */
export async function readPngChunkTypes(blob: Blob): Promise<string[]> {
  const buffer = await blob.arrayBuffer()
  const view = new DataView(buffer)

  // Every PNG file starts with this fixed 8-byte signature.
  const expectedSignature = [137, 80, 78, 71, 13, 10, 26, 10]

  if (buffer.byteLength < expectedSignature.length) {
    throw new Error('Invalid PNG signature')
  }

  for (let i = 0; i < expectedSignature.length; i++) {
    if (view.getUint8(i) !== expectedSignature[i]) {
      throw new Error('Invalid PNG signature')
    }
  }

  const chunkTypes: string[] = []

  // Start reading chunks immediately after the PNG signature.
  let offset = expectedSignature.length

  // Each chunk contains:
  // 4 bytes length, 4 bytes type, variable data, 4 bytes CRC.
  while (offset + 12 <= buffer.byteLength) {
    // PNG stores chunk lengths in big-endian byte order.
    const length = view.getUint32(offset, false)

    // The chunk type consists of four ASCII characters.
    const type = String.fromCharCode(
      view.getUint8(offset + 4),
      view.getUint8(offset + 5),
      view.getUint8(offset + 6),
      view.getUint8(offset + 7),
    )

    // The length field describes only the chunk data.
    const nextOffset = offset + 12 + length

    // Reject chunks extending beyond the available file data.
    if (nextOffset > buffer.byteLength) {
      throw new Error('Invalid PNG chunk length')
    }

    chunkTypes.push(type)
    offset = nextOffset

    // IEND must contain no data and terminate the PNG file.
    if (type === 'IEND') {
      if (length !== 0 || offset !== buffer.byteLength) {
        throw new Error('Invalid PNG ending')
      }

      return chunkTypes
    }
  }

  throw new Error('Missing PNG end chunk')
}
