export type Point = {
  x: number
  y: number
}

export type Size = {
  width: number
  height: number
}

export type Rectangle = Point & Size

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
