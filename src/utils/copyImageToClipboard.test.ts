import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { copyImageToClipboard } from './copyImageToClipboard'

describe('copyImageToClipboard', () => {
  const blob = new Blob(['mock PNG data'], {
    type: 'image/png',
  })

  let clipboardItem: object
  let clipboardItemConstructor: ReturnType<typeof vi.fn>
  let write: ReturnType<typeof vi.fn>

  beforeEach(() => {
    clipboardItem = {}

    clipboardItemConstructor = vi.fn(function () {
      return clipboardItem
    })

    write = vi.fn().mockResolvedValue(undefined)

    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('ClipboardItem', clipboardItemConstructor)

    vi.stubGlobal('navigator', {
      clipboard: {
        write,
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('browser compatibility', () => {
    it('rejects an insecure context', async () => {
      // Arrange
      vi.stubGlobal('isSecureContext', false)

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toThrow(
        'Clipboard API requires a secure context',
      )

      expect(clipboardItemConstructor).not.toHaveBeenCalled()
      expect(write).not.toHaveBeenCalled()
    })

    it('rejects a missing secure context property', async () => {
      // Arrange
      vi.stubGlobal('isSecureContext', undefined)

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toThrow(
        'Clipboard API requires a secure context',
      )

      expect(clipboardItemConstructor).not.toHaveBeenCalled()
      expect(write).not.toHaveBeenCalled()
    })

    it('rejects a missing Clipboard API', async () => {
      // Arrange
      vi.stubGlobal('navigator', {
        clipboard: undefined,
      })

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toThrow(
        'Clipboard API is not available',
      )

      expect(clipboardItemConstructor).not.toHaveBeenCalled()
      expect(write).not.toHaveBeenCalled()
    })

    it('rejects a missing ClipboardItem constructor', async () => {
      // Arrange
      vi.stubGlobal('ClipboardItem', undefined)

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toThrow(
        'Clipboard API is not available',
      )

      expect(write).not.toHaveBeenCalled()
    })

    it('rejects a non-function ClipboardItem constructor', async () => {
      // Arrange
      vi.stubGlobal('ClipboardItem', {})

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toThrow(
        'Clipboard API is not available',
      )

      expect(write).not.toHaveBeenCalled()
    })

    it('rejects a missing clipboard write method', async () => {
      // Arrange
      vi.stubGlobal('navigator', {
        clipboard: {},
      })

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toThrow(
        'Clipboard API write method is not available',
      )

      expect(clipboardItemConstructor).not.toHaveBeenCalled()
    })

    it('rejects a non-function clipboard write method', async () => {
      // Arrange
      vi.stubGlobal('navigator', {
        clipboard: {
          write: true,
        },
      })

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toThrow(
        'Clipboard API write method is not available',
      )

      expect(clipboardItemConstructor).not.toHaveBeenCalled()
    })
  })

  describe('clipboard operations', () => {
    it('creates a ClipboardItem with the PNG blob', async () => {
      // Act
      await copyImageToClipboard(blob)

      // Assert
      expect(clipboardItemConstructor).toHaveBeenCalledTimes(1)
      expect(clipboardItemConstructor).toHaveBeenCalledWith({
        'image/png': blob,
      })
    })

    it('writes the created ClipboardItem to the clipboard', async () => {
      // Act
      await copyImageToClipboard(blob)

      // Assert
      expect(write).toHaveBeenCalledTimes(1)
      expect(write).toHaveBeenCalledWith([clipboardItem])
      expect(write.mock.calls[0][0][0]).toBe(clipboardItem)
    })

    it('resolves successfully after writing to the clipboard', async () => {
      // Act & Assert
      await expect(copyImageToClipboard(blob)).resolves.toBeUndefined()
    })

    it('waits for the clipboard write operation to complete', async () => {
      // Arrange
      let resolveWrite!: () => void

      const writePromise = new Promise<void>((resolve) => {
        resolveWrite = resolve
      })

      write.mockReturnValue(writePromise)

      let isCompleted = false

      // Act
      const copyPromise = copyImageToClipboard(blob).then(() => {
        isCompleted = true
      })

      await Promise.resolve()

      // Assert
      expect(write).toHaveBeenCalledTimes(1)
      expect(isCompleted).toBe(false)

      // Act
      resolveWrite()
      await copyPromise

      // Assert
      expect(isCompleted).toBe(true)
    })
  })

  describe('error handling', () => {
    it('propagates an error from the ClipboardItem constructor', async () => {
      // Arrange
      const error = new Error('Failed to create ClipboardItem')

      clipboardItemConstructor.mockImplementation(function () {
        throw error
      })

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toBe(error)

      expect(clipboardItemConstructor).toHaveBeenCalledTimes(1)
      expect(write).not.toHaveBeenCalled()
    })

    it('propagates a synchronous error from clipboard write', async () => {
      // Arrange
      const error = new Error('Failed to write to clipboard')

      write.mockImplementation(() => {
        throw error
      })

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toBe(error)

      expect(write).toHaveBeenCalledTimes(1)
    })

    it('propagates a rejected clipboard write operation', async () => {
      // Arrange
      const error = new DOMException(
        'Clipboard access denied',
        'NotAllowedError',
      )

      write.mockRejectedValue(error)

      // Act & Assert
      await expect(copyImageToClipboard(blob)).rejects.toBe(error)

      expect(write).toHaveBeenCalledTimes(1)
    })
  })
})
