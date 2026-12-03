import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadImage } from './loadImage'

describe('loadImage', () => {
  let file: File
  let createObjectURL: ReturnType<typeof vi.fn>
  let revokeObjectURL: ReturnType<typeof vi.fn>
  let decode: ReturnType<typeof vi.fn>

  let image: {
    src: string
    naturalWidth: number
    naturalHeight: number
    decode: typeof decode
  }

  beforeEach(() => {
    file = new File([''], 'image.png', { type: 'image/png' })

    createObjectURL = vi.fn().mockReturnValue('blob:test-image')
    revokeObjectURL = vi.fn()

    vi.stubGlobal('URL', {
      createObjectURL,
      revokeObjectURL,
    })

    decode = vi.fn().mockResolvedValue(undefined)

    image = {
      src: '',
      naturalWidth: 1920,
      naturalHeight: 1080,
      decode,
    }

    vi.stubGlobal(
      'Image',
      vi.fn(function () {
        return image
      }),
    )
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns the object URL and image dimensions', async () => {
    // Act
    const result = await loadImage(file)

    // Assert
    expect(result).toEqual({
      url: 'blob:test-image',
      width: 1920,
      height: 1080,
    })

    expect(createObjectURL).toHaveBeenCalledWith(file)
    expect(image.src).toBe('blob:test-image')
    expect(decode).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).not.toHaveBeenCalled()
  })

  it('revokes the object URL when image construction fails', async () => {
    // Arrange
    const error = new Error('Image construction failed')

    vi.mocked(Image).mockImplementation(function () {
      throw error
    })

    // Act
    const promise = loadImage(file)

    // Assert
    await expect(promise).rejects.toBe(error)

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(createObjectURL).toHaveBeenCalledWith(file)
    expect(Image).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-image')
    expect(decode).not.toHaveBeenCalled()
  })

  it('revokes the object URL when decoding fails', async () => {
    // Arrange
    decode.mockRejectedValue(new Error('Decoding failed'))

    // Act
    const promise = loadImage(file)

    // Assert
    await expect(promise).rejects.toThrow('Decoding failed')
    expect(createObjectURL).toHaveBeenCalledWith(file)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-image')
  })

  it('rejects images with zero width', async () => {
    // Arrange
    image.naturalWidth = 0

    // Act
    const promise = loadImage(file)

    // Assert
    await expect(promise).rejects.toThrow('Invalid image dimensions')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-image')
  })

  it('rejects images with zero height', async () => {
    // Arrange
    image.naturalHeight = 0

    // Act
    const promise = loadImage(file)

    // Assert
    await expect(promise).rejects.toThrow('Invalid image dimensions')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-image')
  })
})
