import { useState } from 'react'
import type { Redaction } from '../types/redaction'
import type { Rectangle } from '../utils/geometry'
import type { LoadedImage } from '../utils/loadImage'
import { ImagePreview } from './ImagePreview'
import { RedactionOverlay } from './RedactionOverlay'

type ImageEditorProps = {
  image: LoadedImage
}

export function ImageEditor({ image }: ImageEditorProps) {
  const [redactions, setRedactions] = useState<Redaction[]>([])

  const [selectedRedactionId, setSelectedRedactionId] = useState<string | null>(
    null,
  )

  const [isInteracting, setIsInteracting] = useState(false)

  function handleRectangleComplete(rectangle: Rectangle): void {
    const redaction: Redaction = {
      id: crypto.randomUUID(),
      ...rectangle,
    }

    setRedactions((previousRedactions) => [...previousRedactions, redaction])
    setSelectedRedactionId(redaction.id)
  }

  function handleRedactionMove(updatedRedaction: Redaction): void {
    setRedactions((previousRedactions) =>
      previousRedactions.map((previousRedaction) =>
        previousRedaction.id === updatedRedaction.id
          ? updatedRedaction
          : previousRedaction,
      ),
    )
  }

  function handleRedactionSelect(redactionId: string | null): void {
    setSelectedRedactionId(redactionId)
  }

  function handleRedactionDelete(): void {
    if (selectedRedactionId === null || isInteracting) {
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

  return (
    <>
      <div className="image-editor">
        <ImagePreview src={image.url} alt="Image preview" />
        <RedactionOverlay
          imageSize={{
            width: image.width,
            height: image.height,
          }}
          redactions={redactions}
          selectedRedactionId={selectedRedactionId}
          onRectangleComplete={handleRectangleComplete}
          onRedactionMove={handleRedactionMove}
          onRedactionSelect={handleRedactionSelect}
          onInteractionChange={handleInteractionChange}
        />
      </div>
      <button
        type="button"
        disabled={selectedRedactionId === null || isInteracting}
        onClick={handleRedactionDelete}
      >
        Delete selected
      </button>
    </>
  )
}
