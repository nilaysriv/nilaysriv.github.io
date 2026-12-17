const GIF_LIMIT = 10 * 1024 * 1024

export function imageKind({ name, type }: { name: string; type: string }): 'gif' | 'heic' | 'image' | null {
  if (/^image\/hei[cf]/.test(type) || /\.hei[cf]$/i.test(name)) return 'heic'
  if (type === 'image/gif') return 'gif'
  return type.startsWith('image/') ? 'image' : null
}

const base64 = (blob: Blob) =>
  new Promise<string>((done, failed) => {
    const reader = new FileReader()
    reader.onload = () => done((reader.result as string).split(',')[1])
    reader.onerror = () => failed(reader.error)
    reader.readAsDataURL(blob)
  })

// GIFs are uploaded untouched so they stay animated. Everything else is re-encoded
// through a canvas, which also drops EXIF data including photo location.
export async function prepareImage(file: File, max = 1600): Promise<{ data: string; ext: 'jpg' | 'gif' }> {
  const bad = new Error('not a supported image (use JPG, PNG, WebP, GIF or HEIC)')
  const kind = imageKind(file)
  if (!kind) throw bad
  if (kind === 'gif') {
    if (file.size > GIF_LIMIT) throw new Error('GIF is larger than 10 MB')
    return { data: await base64(file), ext: 'gif' }
  }
  const bitmap = await createImageBitmap(file).catch(async () => {
    if (kind !== 'heic') throw bad
    // Only Safari reads HEIC itself; other browsers load a converter on demand.
    const { heicTo } = await import('heic-to/csp')
    return createImageBitmap(await heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 }))
  })
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return { data: canvas.toDataURL('image/jpeg', 0.85).split(',')[1], ext: 'jpg' }
}
