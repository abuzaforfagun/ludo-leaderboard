export async function shareCard(url: string, filename: string, title: string) {
  // On mobile, try native Web Share API which lets user pick WhatsApp, etc.
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      const res = await fetch(url)
      const blob = await res.blob()
      const file = new File([blob], filename, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title })
        return
      }
    } catch {
      // fall through to download
    }
  }
  // Desktop fallback: download the image
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
