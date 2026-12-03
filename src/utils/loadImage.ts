export type LoadedImage = {
  url: string
  width: number
  height: number
}

export async function loadImage(file: File): Promise<LoadedImage> {
  const url = URL.createObjectURL(file)

  try {
    const image = new Image()

    image.src = url
    await image.decode()

    if (image.naturalWidth === 0 || image.naturalHeight === 0) {
      throw new Error('Invalid image dimensions')
    }

    return {
      url,
      width: image.naturalWidth,
      height: image.naturalHeight,
    }
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}
