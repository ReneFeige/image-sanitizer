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

    try {
      const point = getImagePoint(event)

      event.currentTarget.setPointerCapture(event.pointerId)

      drawingSessionRef.current = {
        pointerId: event.pointerId,
        startPoint: point,
      }

      setDraftRectangle(createRectangle(point, point))
    } catch (error) {
      resetDrawingSession(event)

      console.error('Failed to start drawing session', error)
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const session = drawingSessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      return
    }

    // Abort drawing if the primary button is no longer pressed.
    if ((event.buttons & 1) === 0) {
      resetDrawingSession(event)
      return
    }

    try {
      const point = getImagePoint(event)

      setDraftRectangle(createRectangle(session.startPoint, point))
    } catch (error) {
      resetDrawingSession(event)

      console.error('Failed to update draft rectangle', error)
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const session = drawingSessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    try {
      // Only finalize on a primary button release.
      if (event.button !== 0) {
        return
      }

      const point = getImagePoint(event)

      const rectangle = createRectangle(session.startPoint, point)

      if (rectangle.width === 0 || rectangle.height === 0) {
        console.log('Ignoring zero-area rectangle')
        return
      }

      console.log('Finished rectangle', rectangle)
    } catch (error) {
      console.error('Failed to finish rectangle', error)
    } finally {
      resetDrawingSession(event)
    }
  }

  function resetDrawingSession(event: PointerEvent<HTMLDivElement>): void {
    drawingSessionRef.current = null
    setDraftRectangle(null)

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function handlePointerAbort(event: PointerEvent<HTMLDivElement>) {
    const session = drawingSessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    resetDrawingSession(event)

    console.log(`Pointer aborted (${event.type})`, event.pointerId)
  }

  return (
    <div
      className="redaction-overlay"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerAbort}
      onLostPointerCapture={handlePointerAbort}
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
