/** Phones take photos of 5 MB and more. This is enough to see a stain, and quick over a weak network. */
const LONGEST_SIDE = 1600

/** The same picture as a small JPEG, the right way up. */
export async function smaller(file: Blob, longestSide = LONGEST_SIDE): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => null)
  if (!picture) throw new Error('This photo could not be read. Please take it again.')
  const scale = Math.min(1, longestSide / Math.max(picture.width, picture.height))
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
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('This photo could not be made smaller. Please take it again.'))), 'image/jpeg', 0.8)
  )
}
