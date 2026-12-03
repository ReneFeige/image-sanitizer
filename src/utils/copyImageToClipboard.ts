export async function copyImageToClipboard(blob: Blob): Promise<void> {
  if (!window.isSecureContext) {
    throw new Error('Clipboard API requires a secure context')
  }

  if (!navigator.clipboard || typeof window.ClipboardItem !== 'function') {
    throw new Error('Clipboard API is not available')
  }

  if (typeof navigator.clipboard.write !== 'function') {
    throw new Error('Clipboard API write method is not available')
  }

  const clipboardItem = new ClipboardItem({
    'image/png': blob,
  })

  await navigator.clipboard.write([clipboardItem])
}
