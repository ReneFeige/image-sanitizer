type ImagePreviewProps = {
  src: string
  alt: string
}

export function ImagePreview({ src, alt }: ImagePreviewProps) {
  return <img className="image-preview" src={src} alt={alt} />
}
