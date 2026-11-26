export type Point = {
  x: number
  y: number
}

export type Size = {
  width: number
  height: number
}

export type Rectangle = Point & Size

function isValidPoint(point: Point): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y)
}

function isValidSize(size: Size): boolean {
  return (
    Number.isFinite(size.width) &&
    Number.isFinite(size.height) &&
    size.width > 0 &&
    size.height > 0
  )
}

export function toImagePoint(
  point: Point,
  displayedSize: Size,
  imageSize: Size,
): Point {
  if (!isValidPoint(point)) {
    throw new Error('Invalid point')
  }

  if (!isValidSize(displayedSize)) {
    throw new Error('Invalid displayed size')
  }

  if (!isValidSize(imageSize)) {
    throw new Error('Invalid image size')
  }

  const scaleX = imageSize.width / displayedSize.width
  const scaleY = imageSize.height / displayedSize.height

  return {
    x: point.x * scaleX,
    y: point.y * scaleY,
  }
}

export function clampPoint(point: Point, imageSize: Size): Point {
  if (!isValidPoint(point)) {
    throw new Error('Invalid point')
  }

  if (!isValidSize(imageSize)) {
    throw new Error('Invalid image size')
  }

  return {
    x: Math.max(0, Math.min(imageSize.width, point.x)),
    y: Math.max(0, Math.min(imageSize.height, point.y)),
  }
}

export function createRectangle(startPoint: Point, endPoint: Point): Rectangle {
  if (!isValidPoint(startPoint) || !isValidPoint(endPoint)) {
    throw new Error('Invalid point')
  }

  const minX = Math.min(startPoint.x, endPoint.x)
  const minY = Math.min(startPoint.y, endPoint.y)
  const maxX = Math.max(startPoint.x, endPoint.x)
  const maxY = Math.max(startPoint.y, endPoint.y)

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  }
}
