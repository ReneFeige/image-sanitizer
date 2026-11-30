import type { Rectangle, Size } from '../utils/geometry'

type RedactionRectangleProps = {
  rectangle: Rectangle
  imageSize: Size
  isSelected: boolean
}

export function RedactionRectangle({
  rectangle,
  imageSize,
  isSelected,
}: RedactionRectangleProps) {
  return (
    <div
      className={`redaction-rectangle${isSelected ? ' redaction-rectangle--selected' : ''}`}
      style={{
        left: `${(rectangle.x / imageSize.width) * 100}%`,
        top: `${(rectangle.y / imageSize.height) * 100}%`,
        width: `${(rectangle.width / imageSize.width) * 100}%`,
        height: `${(rectangle.height / imageSize.height) * 100}%`,
      }}
    />
  )
}
