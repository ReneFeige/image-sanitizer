import { useRef, useState, type PointerEvent } from 'react'
import {
  clampPoint,
  createRectangle,
  isPointInRectangle,
  moveRectangle,
  toImagePoint,
  type Point,
  type Rectangle,
  type Size,
} from '../utils/geometry'
import { RedactionRectangle } from './RedactionRectangle'
import type { Redaction } from '../types/redaction'

type RedactionOverlayProps = {
  imageSize: Size
  redactions: Redaction[]
  selectedRedactionId: string | null
  disabled: boolean
  onRectangleComplete: (rectangle: Rectangle) => void
  onRedactionMove: (redaction: Redaction) => void
  onRedactionSelect: (redactionId: string | null) => void
  onInteractionChange: (isActive: boolean) => void
}

type DrawingSession = {
  type: 'drawing'
  pointerId: number
  startPoint: Point
}

type MovingSession = {
  type: 'moving'
  pointerId: number
  startPoint: Point
  originalRedaction: Redaction
}

type InteractionSession = DrawingSession | MovingSession

type OverlayCursor = 'crosshair' | 'grab' | 'grabbing'

export function RedactionOverlay({
  imageSize,
  redactions,
  onRectangleComplete,
  onRedactionMove,
  selectedRedactionId,
  onRedactionSelect,
  onInteractionChange,
  disabled,
}: RedactionOverlayProps) {
  const interactionSessionRef = useRef<InteractionSession | null>(null)

  const [draftRectangle, setDraftRectangle] = useState<Rectangle | null>(null)
  const [movingRedaction, setMovingRedaction] = useState<Redaction | null>(null)
  const [cursor, setCursor] = useState<OverlayCursor>('crosshair')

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

    return toImagePoint(position, displayedSize, imageSize)
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || interactionSessionRef.current) {
      return
    }

    // Only start on a primary button press.
    if (event.button !== 0) {
      return
    }

    try {
      const point = clampPoint(getImagePoint(event), imageSize)

      const hitRedaction = findHitRedaction(point)

      event.currentTarget.setPointerCapture(event.pointerId)

      onRedactionSelect(hitRedaction ? hitRedaction.id : null)

      if (hitRedaction) {
        interactionSessionRef.current = {
          type: 'moving',
          pointerId: event.pointerId,
          startPoint: point,
          originalRedaction: hitRedaction,
        }

        setCursor('grabbing')
        setMovingRedaction(hitRedaction)
      } else {
        interactionSessionRef.current = {
          type: 'drawing',
          pointerId: event.pointerId,
          startPoint: point,
        }

        setCursor('crosshair')
        setDraftRectangle(createRectangle(point, point))
      }

      onInteractionChange(true)
    } catch (error) {
      resetInteractionSession(event)

      console.error('Failed to start interaction session', error)
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const session = interactionSessionRef.current

    if (disabled) {
      if (session?.pointerId === event.pointerId) {
        resetInteractionSession(event)
      }

      return
    }

    if (!session) {
      try {
        setCursor(getHoverCursor(getImagePoint(event)))
      } catch (error) {
        setCursor('crosshair')

        console.error('Failed to update hover cursor', error)
      }

      return
    }

    if (session.pointerId !== event.pointerId) {
      return
    }

    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      return
    }

    // Abort interaction if the primary button is no longer pressed.
    if ((event.buttons & 1) === 0) {
      resetInteractionSession(event)
      return
    }

    try {
      const point = getImagePoint(event)

      if (session.type === 'moving') {
        setMovingRedaction(calculateMovedRedaction(session, point))
      } else {
        const clampedPoint = clampPoint(point, imageSize)

        setDraftRectangle(createRectangle(session.startPoint, clampedPoint))
      }
    } catch (error) {
      resetInteractionSession(event)

      console.error('Failed to update interaction preview', error)
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const session = interactionSessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    if (disabled) {
      resetInteractionSession(event)
      return
    }

    let nextCursor: OverlayCursor = 'crosshair'

    try {
      const point = getImagePoint(event)

      // Only finalize on a primary button release.
      if (event.button !== 0) {
        nextCursor = getHoverCursor(point)
        return
      }

      if (session.type === 'moving') {
        const updatedRedaction = calculateMovedRedaction(session, point)

        const updatedRedactions = redactions.map((redaction) =>
          redaction.id === updatedRedaction.id ? updatedRedaction : redaction,
        )

        nextCursor = getHoverCursor(point, updatedRedactions)

        onRedactionMove(updatedRedaction)
        return
      }

      const clampedPoint = clampPoint(point, imageSize)

      const rectangle = createRectangle(session.startPoint, clampedPoint)

      if (rectangle.width === 0 || rectangle.height === 0) {
        console.log('Ignoring zero-area rectangle')
        nextCursor = getHoverCursor(point)
        return
      }

      nextCursor = isPointInRectangle(point, rectangle)
        ? 'grab'
        : getHoverCursor(point)

      onRectangleComplete(rectangle)
    } catch (error) {
      nextCursor = 'crosshair'

      console.error('Failed to finish interaction', error)
    } finally {
      resetInteractionSession(event, nextCursor)
    }
  }

  function resetInteractionSession(
    event: PointerEvent<HTMLDivElement>,
    nextCursor: OverlayCursor = 'crosshair',
  ): void {
    interactionSessionRef.current = null
    setDraftRectangle(null)
    setMovingRedaction(null)
    setCursor(nextCursor)
    onInteractionChange(false)

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function handlePointerAbort(event: PointerEvent<HTMLDivElement>) {
    const session = interactionSessionRef.current

    if (!session || session.pointerId !== event.pointerId) {
      return
    }

    let nextCursor: OverlayCursor = 'crosshair'

    try {
      if (event.type !== 'pointercancel') {
        nextCursor = getHoverCursor(getImagePoint(event))
      }
    } catch (error) {
      console.error('Failed to calculate cursor after abort', error)
    } finally {
      resetInteractionSession(event, nextCursor)
    }

    console.log(`Pointer aborted (${event.type})`, event.pointerId)
  }

  function calculateMovedRedaction(
    session: MovingSession,
    point: Point,
  ): Redaction {
    const delta: Point = {
      x: point.x - session.startPoint.x,
      y: point.y - session.startPoint.y,
    }

    const rectangle = moveRectangle(session.originalRedaction, delta, imageSize)

    return { id: session.originalRedaction.id, ...rectangle }
  }

  function findHitRedaction(
    point: Point,
    candidates: Redaction[] = redactions,
  ): Redaction | undefined {
    return candidates.findLast((redaction) =>
      isPointInRectangle(point, redaction),
    )
  }

  function getHoverCursor(
    point: Point,
    candidates: Redaction[] = redactions,
  ): OverlayCursor {
    return findHitRedaction(point, candidates) ? 'grab' : 'crosshair'
  }

  return (
    <div
      className="redaction-overlay"
      style={{ cursor: disabled ? 'default' : cursor }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerAbort}
      onLostPointerCapture={handlePointerAbort}
    >
      {redactions.map((redaction) => (
        <RedactionRectangle
          key={redaction.id}
          rectangle={
            !disabled && movingRedaction?.id === redaction.id
              ? movingRedaction
              : redaction
          }
          imageSize={imageSize}
          isSelected={!disabled && selectedRedactionId === redaction.id}
        />
      ))}

      {!disabled && draftRectangle && (
        <RedactionRectangle
          rectangle={draftRectangle}
          imageSize={imageSize}
          isSelected={true}
        />
      )}
    </div>
  )
}
