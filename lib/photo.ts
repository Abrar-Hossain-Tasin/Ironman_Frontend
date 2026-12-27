/** Phones take photos of 5 MB and more. This is enough to see a stain, and quick over a weak network. */
const LONGEST_SIDE = 1600

/** The same picture as a small JPEG, the right way up. */
export async function smaller(file: Blob, quality = 0.8): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => null)
  if (!picture) throw new Error('This photo could not be read. Please take it again.')
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  const paper = canvas.getContext('2d')
  if (paper) {
    // Where a picture is transparent, a JPEG would be black
    paper.fillStyle = '#ffffff'
    paper.fillRect(0, 0, canvas.width, canvas.height)
    paper.drawImage(picture, 0, 0, canvas.width, canvas.height)
  }
  picture.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('This photo could not be processed. Please take it again.'))), 'image/jpeg', quality)
  )
}

const LONGEST_LOGO = 1200

/** A logo keeps what is transparent in it, so it stays a PNG. */
export async function logoFile(file: Blob): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => null)
  if (!picture) throw new Error('This picture could not be read. Please choose a PNG or a JPEG.')
  const scale = Math.min(1, LONGEST_LOGO / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(picture.width * scale))
  canvas.height = Math.max(1, Math.round(picture.height * scale))
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('This picture could not be read. Please choose a PNG or a JPEG.'))), 'image/png'))
}
