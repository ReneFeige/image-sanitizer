import { useEffect, useState } from 'react'
import { ImagePreview } from './components/ImagePreview'
import { loadImage, type LoadedImage } from './utils/loadImage'

function App() {
  const [image, setImage] = useState<LoadedImage | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isActive = true
    let pasteVersion = 0
    let activeUrl: string | null = null

    const handlePaste = async (event: ClipboardEvent) => {
      const target = event.target

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest('input, textarea, select, [contenteditable]'))
      ) {
        return
      }

      const items = event.clipboardData?.items

      if (!items) {
        return
      }

      for (const item of items) {
        if (!item.type.startsWith('image/')) {
          continue
        }

        const file = item.getAsFile()

        if (!file) {
          continue
        }

        const currentVersion = ++pasteVersion

        try {
          const loadedImage = await loadImage(file)

          if (!isActive || currentVersion !== pasteVersion) {
            URL.revokeObjectURL(loadedImage.url)
            return
          }

          const previousUrl = activeUrl

          activeUrl = loadedImage.url
          setImage(loadedImage)
          setError(null)

          if (previousUrl) {
            URL.revokeObjectURL(previousUrl)
          }

          setImage(loadedImage)
          setError(null)
        } catch {
          if (isActive && currentVersion === pasteVersion) {
            setError('The image could not be loaded. Please try again.')
          }
        }

        break
      }
    }

    window.addEventListener('paste', handlePaste)

    return () => {
      isActive = false
      window.removeEventListener('paste', handlePaste)

      if (activeUrl) {
        URL.revokeObjectURL(activeUrl)
        activeUrl = null
      }
    }
  }, [])

  return (
    <main>
      <h1>Image Sanitizer</h1>
      <p>Protect sensitive information in images before sharing.</p>

      {error && <p role="alert">{error}</p>}

      {image ? (
        <ImagePreview src={image.url} alt="Image preview" />
      ) : (
        <p>Paste a screenshot with Ctrl + V to get started.</p>
      )}
    </main>
  )
}

export default App
