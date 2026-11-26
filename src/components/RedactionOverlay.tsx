import { useRef, useState, type PointerEvent } from 'react'
import {
  clampPoint,
  createRectangle,
  toImagePoint,
  type Point,
  type Rectangle,
  type Size,
} from '../utils/geometry'

type RedactionOverlayProps = {
  imageSize: Size
}

type DrawingSession = {
  pointerId: number
  startPoint: Point
}

export function RedactionOverlay({ imageSize }: RedactionOverlayProps) {
  const drawingSessionRef = useRef<DrawingSession | null>(null)

  const [draftRectangle, setDraftRectangle] = useState<Rectangle | null>(null)

  function getImagePoint(event: PointerEvent<HTMLDivElement>): Point {
    const bounds = event.currentTarget.getBoundingClientRect()

    const position: Point = {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    }

    const displayedSize: Size = {
      width: bounds.width,
      height: bounds.height,
    }

    const imagePosition = toImagePoint(position, displayedSize, imageSize)

    return clampPoint(imagePosition, imageSize)
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (drawingSessionRef.current) {
      return
    }

    // Only start on a primary button press.
    if (event.button !== 0) {
      return
    }

    const point = getImagePoint(event)

    event.currentTarget.setPointerCapture(event.pointerId)

    drawingSessionRef.current = {
      pointerId: event.pointerId,
      startPoint: point,
    }

    setDraftRectangle(createRectangle(point, point))
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const session = drawingSessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      return
    }

    // Check if the primary button is still pressed, regardless of other buttons.
    if ((event.buttons & 1) === 0) {
      return
    }

    const point = getImagePoint(event)

    setDraftRectangle(createRectangle(session.startPoint, point))
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const session = drawingSessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    const point = getImagePoint(event)

    const rectangle = createRectangle(session.startPoint, point)

    drawingSessionRef.current = null
    setDraftRectangle(null)

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    console.log('Finished rectangle', rectangle)
  }

  return (
    <div
      className="redaction-overlay"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {draftRectangle && (
        <div
          className="redaction-rectangle"
          style={{
            left: `${(draftRectangle.x / imageSize.width) * 100}%`,
            top: `${(draftRectangle.y / imageSize.height) * 100}%`,
            width: `${(draftRectangle.width / imageSize.width) * 100}%`,
            height: `${(draftRectangle.height / imageSize.height) * 100}%`,
          }}
        />
      )}
    </div>
  )
}
