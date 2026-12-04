import type { SyntheticEvent } from 'react'

type ImagePreviewProps = {
  src: string
  alt: string
  className?: string
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void
  onError?: (event: SyntheticEvent<HTMLImageElement>) => void
}

export function ImagePreview({
  src,
  alt,
  className,
  onLoad,
  onError,
}: ImagePreviewProps) {
  return (
    <img
      className={`image-preview${className ? ` ${className}` : ''}`}
      src={src}
      alt={alt}
      onLoad={onLoad}
      onError={onError}
    />
  )
}
