import { useEffect, useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'
import type { Redaction } from '../types/redaction'
import type { Rectangle } from '../utils/geometry'
import type { LoadedImage } from '../utils/loadImage'
import { ImagePreview } from './ImagePreview'
import { RedactionOverlay } from './RedactionOverlay'
import { exportImage } from '../utils/exportImage'
import { downloadFile } from '../utils/downloadFile'
import { copyImageToClipboard } from '../utils/copyImageToClipboard'

type ImageEditorProps = {
  image: LoadedImage
}

type ExportState =
  | { status: 'editing' }
  | { status: 'processing' }
  | {
      status: 'loading-preview'
      blob: Blob
      url: string
    }
  | {
      status: 'ready'
      blob: Blob
      url: string
    }

type Feedback = {
  type: 'success' | 'error'
  message: string
}

export function ImageEditor({ image }: ImageEditorProps) {
  const [redactions, setRedactions] = useState<Redaction[]>([])

  const [selectedRedactionId, setSelectedRedactionId] = useState<string | null>(
    null,
  )

  const [isInteracting, setIsInteracting] = useState(false)

  const [exportState, setExportState] = useState<ExportState>({
    status: 'editing',
  })

  const [isCopying, setIsCopying] = useState(false)

  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const isEditing = exportState.status === 'editing'

  const isMountedRef = useRef(false)
  const exportedUrlRef = useRef<string | null>(null)
  const isExportingRef = useRef(false)
  const isCopyingRef = useRef(false)

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
      releaseExportedUrl(exportedUrlRef)
    }
  }, [])

  function handleRectangleComplete(rectangle: Rectangle): void {
    if (!isEditing) {
      return
    }

    const redaction: Redaction = {
      id: crypto.randomUUID(),
      ...rectangle,
    }

    setRedactions((previousRedactions) => [...previousRedactions, redaction])
    setSelectedRedactionId(redaction.id)
  }

  function handleRedactionMove(updatedRedaction: Redaction): void {
    if (!isEditing) {
      return
    }

    setRedactions((previousRedactions) =>
      previousRedactions.map((previousRedaction) =>
        previousRedaction.id === updatedRedaction.id
          ? updatedRedaction
          : previousRedaction,
      ),
    )
  }

  function handleRedactionSelect(redactionId: string | null): void {
    if (!isEditing) {
      return
    }

    setSelectedRedactionId(redactionId)
  }

  function handleRedactionDelete(): void {
    if (!isEditing || selectedRedactionId === null || isInteracting) {
      return
    }

    setRedactions((previousRedactions) =>
      previousRedactions.filter(
        (redaction) => redaction.id !== selectedRedactionId,
      ),
    )
    setSelectedRedactionId(null)
  }

  function handleInteractionChange(isActive: boolean): void {
    setIsInteracting(isActive)
  }

  async function handleApplyRedactions(): Promise<void> {
    if (!isEditing || isInteracting || isExportingRef.current) {
      return
    }

    setFeedback(null)

    isExportingRef.current = true

    setExportState({ status: 'processing' })

    try {
      const exportedBlob = await exportImage(image, redactions)

      if (!isMountedRef.current) {
        return
      }

      const objectUrl = URL.createObjectURL(exportedBlob)
      exportedUrlRef.current = objectUrl

      setExportState({
        status: 'loading-preview',
        blob: exportedBlob,
        url: objectUrl,
      })
    } catch (error) {
      if (!isMountedRef.current) {
        return
      }

      setExportState({ status: 'editing' })
      setFeedback({
        type: 'error',
        message: 'Failed to apply redactions. Please try again.',
      })

      console.error('Failed to export image with redactions.', error)
    } finally {
      isExportingRef.current = false
    }
  }

  async function handlePreviewLoad(
    event: SyntheticEvent<HTMLImageElement>,
  ): Promise<void> {
    if (exportState.status !== 'loading-preview') {
      return
    }

    const previewImage = event.currentTarget
    const { blob, url } = exportState

    try {
      await previewImage.decode()

      if (!isMountedRef.current || exportedUrlRef.current !== url) {
        return
      }

      if (
        previewImage.naturalWidth !== image.width ||
        previewImage.naturalHeight !== image.height
      ) {
        throw new Error('Exported preview dimensions do not match')
      }

      setExportState({
        status: 'ready',
        blob,
        url,
      })
    } catch (error) {
      handlePreviewFailure(url, error)
    }
  }

  function handlePreviewError(): void {
    if (
      exportState.status !== 'loading-preview' &&
      exportState.status !== 'ready'
    ) {
      return
    }

    handlePreviewFailure(
      exportState.url,
      new Error('Failed to load exported image preview'),
    )
  }

  function handlePreviewFailure(url: string, error: unknown): void {
    if (!isMountedRef.current || exportedUrlRef.current !== url) {
      return
    }

    releaseExportedUrl(exportedUrlRef)

    setExportState({ status: 'editing' })

    setFeedback({
      type: 'error',
      message: 'Failed to load image preview. Please try again.',
    })

    console.error('Failed to load exported image preview.', error)
  }

  function handleEditRedactions(): void {
    if (exportState.status !== 'ready' || isCopyingRef.current) {
      return
    }

    setFeedback(null)

    releaseExportedUrl(exportedUrlRef)
    setExportState({ status: 'editing' })
  }

  function handleDownload(): void {
    if (exportState.status !== 'ready') {
      return
    }

    setFeedback(null)

    const blob = exportState.blob
    const fileName = 'sanitized-image.png'

    try {
      downloadFile(blob, fileName)

      setFeedback({
        type: 'success',
        message: 'Image download started.',
      })
    } catch (error) {
      setFeedback({
        type: 'error',
        message: 'Failed to download image. Please try again.',
      })
      console.error('Failed to download image.', error)
    }
  }

  async function handleCopyImageToClipboard(): Promise<void> {
    if (exportState.status !== 'ready' || isCopyingRef.current) {
      return
    }

    setFeedback(null)

    isCopyingRef.current = true
    setIsCopying(true)

    try {
      await copyImageToClipboard(exportState.blob)

      if (!isMountedRef.current) {
        return
      }

      setFeedback({ type: 'success', message: 'Image copied to clipboard.' })
      console.log('Image copied to clipboard.')
    } catch (error) {
      if (!isMountedRef.current) {
        return
      }

      setFeedback({
        type: 'error',
        message:
          'Failed to copy image to clipboard. You can download the image instead.',
      })
      console.error('Failed to copy image to clipboard.', error)
    } finally {
      isCopyingRef.current = false

      if (isMountedRef.current) {
        setIsCopying(false)
      }
    }
  }

  return (
    <>
      <div className="image-editor">
        {exportState.status !== 'ready' && (
          <>
            <ImagePreview src={image.url} alt="Image preview" />
            <RedactionOverlay
              imageSize={{
                width: image.width,
                height: image.height,
              }}
              redactions={redactions}
              selectedRedactionId={selectedRedactionId}
              disabled={!isEditing}
              onRectangleComplete={handleRectangleComplete}
              onRedactionMove={handleRedactionMove}
              onRedactionSelect={handleRedactionSelect}
              onInteractionChange={handleInteractionChange}
            />
          </>
        )}

        {(exportState.status === 'loading-preview' ||
          exportState.status === 'ready') && (
          <ImagePreview
            key={exportState.url}
            src={exportState.url}
            alt="Exported image preview"
            className={
              exportState.status === 'loading-preview'
                ? 'image-preview--loading'
                : undefined
            }
            onLoad={handlePreviewLoad}
            onError={handlePreviewError}
          />
        )}
      </div>
      <button
        type="button"
        disabled={!isEditing || selectedRedactionId === null || isInteracting}
        onClick={handleRedactionDelete}
      >
        Delete selected
      </button>
      {exportState.status === 'ready' ? (
        <button
          type="button"
          disabled={isCopying}
          onClick={handleEditRedactions}
        >
          Edit redactions
        </button>
      ) : (
        <button
          type="button"
          disabled={!isEditing || isInteracting}
          onClick={handleApplyRedactions}
        >
          {isEditing ? 'Apply redactions' : 'Processing...'}
        </button>
      )}
      <button
        type="button"
        disabled={exportState.status !== 'ready'}
        onClick={handleDownload}
      >
        Download PNG
      </button>
      <button
        type="button"
        disabled={exportState.status !== 'ready' || isCopying}
        onClick={handleCopyImageToClipboard}
      >
        {isCopying ? 'Copying...' : 'Copy image'}
      </button>
      {feedback && (
        <p
          className={`feedback feedback--${feedback.type}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          {feedback.message}
        </p>
      )}
    </>
  )
}

function releaseExportedUrl(urlRef: { current: string | null }): void {
  if (urlRef.current !== null) {
    URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
  }
}
