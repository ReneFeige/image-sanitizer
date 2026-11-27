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

  function handleRectangleComplete(rectangle: Rectangle): void {
    const redaction: Redaction = {
      id: crypto.randomUUID(),
      ...rectangle,
    }

    setRedactions((previousRedactions) => {
      return [...previousRedactions, redaction]
    })
  }

  return (
    <div className="image-editor">
      <ImagePreview src={image.url} alt="Image preview" />
      <RedactionOverlay
        imageSize={{
          width: image.width,
          height: image.height,
        }}
        redactions={redactions}
        onRectangleComplete={handleRectangleComplete}
      />
    </div>
  )
}
