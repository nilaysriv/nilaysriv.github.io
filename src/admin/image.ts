// Re-encoding through a canvas also drops EXIF data, including photo location.
export async function resizeToJpeg(file: File, max = 1600): Promise<string> {
  const bad = new Error(`not a supported image (use JPG, PNG, WebP or GIF)`)
  if (!file.type.startsWith('image/')) throw bad
  const bitmap = await createImageBitmap(file).catch(() => { throw bad })
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1]
}
