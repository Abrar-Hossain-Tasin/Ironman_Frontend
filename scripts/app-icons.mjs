// Makes the pictures of the app (icon and start screen) and of the website on a Home Screen from the logo. Run it again if the logo changes.
import { readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '..')
const res = join(root, 'android/app/src/main/res')
const logo = join(root, 'public/Ironman-logo.png')
const white = { r: 255, g: 255, b: 255, alpha: 1 }
// The same as in android/app/src/main/res/values/colors.xml
const page = { r: 230, g: 234, b: 245, alpha: 1 }
const clear = { r: 255, g: 255, b: 255, alpha: 0 }
const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }

/** A part of the logo without the empty space around it. */
const part = async (left, top, width, height) => sharp(await sharp(logo).extract({ left, top, width, height }).png().toBuffer()).trim().toBuffer()
/**
 * The logo is almost four times as wide as an icon. So its three parts stand below each other: sign, name and motto. The
 * widths are parts of the 72 that a phone shows, and all corners stay inside the circle that every phone leaves.
 */
const stacked = [[await part(0, 0, 335, 320), 27], [await part(340, 0, 876, 219), 50], [await part(340, 220, 876, 100), 50]]
const GAP = 1.8

/** Something in the middle of a picture, as wide as `share` of it. */
async function picture(what, width, height, share, background, file) {
  const side = Math.round(Math.min(width, height) * share)
  const small = await sharp(what).resize(side, side, { fit: 'inside' }).toBuffer()
  writeFileSync(file, await sharp({ create: { width, height, channels: 4, background } })
    .composite([{ input: small, gravity: 'centre' }]).png({ palette: true }).toBuffer())
}

/** @param shown how many of the 72 parts the whole picture has */
async function icon(size, shown, background, file) {
  const one = size / shown
  const layers = []
  let top = 0
  for (const [what, wide] of stacked) {
    const { data, info } = await sharp(what).resize({ width: Math.round(wide * one) }).toBuffer({ resolveWithObject: true })
    layers.push({ input: data, left: Math.round((size - info.width) / 2), top })
    top += info.height + Math.round(GAP * one)
  }
  const above = Math.round((size - top + GAP * one) / 2)
  writeFileSync(file, await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite(layers.map((layer) => ({ ...layer, top: layer.top + above }))).png({ palette: true }).toBuffer())
}

for (const [name, size] of Object.entries(sizes)) {
  await icon(size, 72, white, join(res, `mipmap-${name}/ic_launcher.png`))
  await icon(size, 72, white, join(res, `mipmap-${name}/ic_launcher_round.png`))
  // Android cuts a shape out of the middle two thirds of this one
  await icon(size * 2.25, 108, clear, join(res, `mipmap-${name}/ic_launcher_foreground.png`))
}
// The website on a Home Screen. An iPhone takes the first one, makes the corners round itself and fills clear places with black
await icon(180, 66, white, join(root, 'app/apple-icon.png'))
for (const size of [192, 512]) await icon(size, 66, white, join(root, `public/icon-${size}.png`))
for (const folder of readdirSync(res).filter((name) => /^drawable(-(land|port)-\w+)?$/.test(name))) {
  const file = join(res, folder, 'splash.png')
  const { width, height } = await sharp(file).metadata()
  await picture(logo, width, height, 0.6, page, file)
}
