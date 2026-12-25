// Makes the pictures of the app (icon and start screen) from the logo. Run it again if the logo changes.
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

/** Only the sign on the left side, because words cannot be read in an icon. */
const sign = await sharp(logo).extract({ left: 0, top: 0, width: 335, height: 320 }).png().toBuffer().then((part) => sharp(part).trim().toBuffer())

/** Something in the middle of a picture, as wide as `share` of it. */
async function picture(what, width, height, share, background, file) {
  const side = Math.round(Math.min(width, height) * share)
  const small = await sharp(what).resize(side, side, { fit: 'inside' }).toBuffer()
  writeFileSync(file, await sharp({ create: { width, height, channels: 4, background } })
    .composite([{ input: small, gravity: 'centre' }]).png({ palette: true }).toBuffer())
}

for (const [name, size] of Object.entries(sizes)) {
  await picture(sign, size, size, 0.8, white, join(res, `mipmap-${name}/ic_launcher.png`))
  await picture(sign, size, size, 0.62, white, join(res, `mipmap-${name}/ic_launcher_round.png`))
  // Android cuts a shape out of the middle two thirds of this one
  await picture(sign, size * 2.25, size * 2.25, 0.4, clear, join(res, `mipmap-${name}/ic_launcher_foreground.png`))
}
for (const folder of readdirSync(res).filter((name) => /^drawable(-(land|port)-\w+)?$/.test(name))) {
  const file = join(res, folder, 'splash.png')
  const { width, height } = await sharp(file).metadata()
  await picture(logo, width, height, 0.6, page, file)
}
