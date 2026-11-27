import type { Rectangle, Size } from '../utils/geometry'

type RedactionRectangleProps = {
  rectangle: Rectangle
  imageSize: Size
}

export function RedactionRectangle({
  rectangle,
  imageSize,
}: RedactionRectangleProps) {
  return (
    <div
      className="redaction-rectangle"
      style={{
        left: `${(rectangle.x / imageSize.width) * 100}%`,
        top: `${(rectangle.y / imageSize.height) * 100}%`,
        width: `${(rectangle.width / imageSize.width) * 100}%`,
        height: `${(rectangle.height / imageSize.height) * 100}%`,
      }}
    />
  )
}
