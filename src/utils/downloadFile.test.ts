import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadFile } from './downloadFile'

describe('downloadFile', () => {
  const blob = new Blob(['mock PNG data'], {
    type: 'image/png',
  })

  const filename = 'sanitized-image.png'
  const objectUrl = 'blob:download-image'

  let link: HTMLAnchorElement
  let createObjectURL: ReturnType<typeof vi.fn>
  let revokeObjectURL: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()

    createObjectURL = vi.fn().mockReturnValue(objectUrl)
    revokeObjectURL = vi.fn()

    vi.stubGlobal('URL', {
      createObjectURL,
      revokeObjectURL,
    })

    link = document.createElement('a')

    vi.spyOn(link, 'click').mockImplementation(() => undefined)
    vi.spyOn(document, 'createElement').mockReturnValue(link)
  })

  afterEach(() => {
    link.remove()

    vi.clearAllTimers()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('creates an object URL from the provided blob', () => {
    // Act
    downloadFile(blob, filename)

    // Assert
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(createObjectURL).toHaveBeenCalledWith(blob)
  })

  it('creates an anchor element', () => {
    // Act
    downloadFile(blob, filename)

    // Assert
    expect(document.createElement).toHaveBeenCalledTimes(1)
    expect(document.createElement).toHaveBeenCalledWith('a')
  })

  it('configures the download link with the URL and filename', () => {
    // Act
    downloadFile(blob, filename)

    // Assert
    expect(link.href).toBe(objectUrl)
    expect(link.download).toBe(filename)
  })

  it('initiates the download by clicking the link', () => {
    // Act
    downloadFile(blob, filename)

    // Assert
    expect(link.click).toHaveBeenCalledTimes(1)
  })

  it('attaches the link to the document body before clicking', () => {
    // Arrange
    vi.mocked(link.click).mockImplementation(() => {
      expect(link.parentElement).toBe(document.body)
    })

    // Act
    downloadFile(blob, filename)

    // Assert
    expect(link.click).toHaveBeenCalledTimes(1)
  })

  it('removes the link after initiating the download', () => {
    // Act
    downloadFile(blob, filename)

    // Assert
    expect(link.isConnected).toBe(false)
    expect(link.parentElement).toBeNull()
  })

  it('revokes the object URL after 1000 milliseconds', () => {
    // Act
    downloadFile(blob, filename)

    // Assert
    expect(revokeObjectURL).not.toHaveBeenCalled()

    vi.advanceTimersByTime(999)

    expect(revokeObjectURL).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)

    expect(revokeObjectURL).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith(objectUrl)
  })

  it('propagates an error if creating the object URL fails', () => {
    // Arrange
    const error = new Error('Failed to create object URL')

    createObjectURL.mockImplementation(() => {
      throw error
    })

    // Act & Assert
    expect(() => downloadFile(blob, filename)).toThrow(error)

    expect(link.click).not.toHaveBeenCalled()
    expect(link.isConnected).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    expect(revokeObjectURL).not.toHaveBeenCalled()
  })

  it('cleans up resources if appending the link fails', () => {
    // Arrange
    const error = new Error('Failed to append download link')

    vi.spyOn(document.body, 'appendChild').mockImplementation(() => {
      throw error
    })

    // Act & Assert
    expect(() => downloadFile(blob, filename)).toThrow(error)

    expect(link.click).not.toHaveBeenCalled()
    expect(link.isConnected).toBe(false)
    expect(revokeObjectURL).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1000)

    expect(revokeObjectURL).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith(objectUrl)
  })

  it('cleans up resources if clicking the link fails', () => {
    // Arrange
    const error = new Error('Failed to initiate download')

    vi.mocked(link.click).mockImplementation(() => {
      throw error
    })

    // Act & Assert
    expect(() => downloadFile(blob, filename)).toThrow(error)

    expect(link.click).toHaveBeenCalledTimes(1)
    expect(link.isConnected).toBe(false)
    expect(revokeObjectURL).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1000)

    expect(revokeObjectURL).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith(objectUrl)
  })

  it('revokes object URLs independently for multiple downloads', () => {
    // Arrange
    const firstUrl = 'blob:first-download'
    const secondUrl = 'blob:second-download'

    createObjectURL.mockReturnValueOnce(firstUrl).mockReturnValueOnce(secondUrl)

    // Act
    downloadFile(blob, 'first.png')

    vi.advanceTimersByTime(500)

    downloadFile(blob, 'second.png')

    // Assert
    expect(revokeObjectURL).not.toHaveBeenCalled()

    vi.advanceTimersByTime(500)

    expect(revokeObjectURL).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenNthCalledWith(1, firstUrl)

    vi.advanceTimersByTime(500)

    expect(revokeObjectURL).toHaveBeenCalledTimes(2)
    expect(revokeObjectURL).toHaveBeenNthCalledWith(2, secondUrl)
  })
})
