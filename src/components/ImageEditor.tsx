import type { LoadedImage } from '../utils/loadImage'
import { ImagePreview } from './ImagePreview'
import { RedactionOverlay } from './RedactionOverlay'

type ImageEditorProps = {
  image: LoadedImage
}

export function ImageEditor({ image }: ImageEditorProps) {
  return (
    <div className="image-editor">
      <ImagePreview src={image.url} alt="Image preview" />
      <RedactionOverlay
        imageSize={{
          width: image.width,
          height: image.height,
        }}
      />
    </div>
  )
}
