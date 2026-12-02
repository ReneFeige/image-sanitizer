export function downloadFile(blob: Blob, filename: string): void {
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)

  try {
    link.href = url
    link.download = filename

    document.body.appendChild(link)
    link.click()
  } finally {
    link.remove()

    // Allow the browser to initiate the download before revoking the URL.
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)
  }
}
