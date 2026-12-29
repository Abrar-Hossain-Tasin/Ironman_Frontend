// Builds the pages of the Android app into out-app and packs them, with Node 24 and Java 21, into an app file.
//   node scripts/build-app.mjs            pages and a test app that talks to this computer through the USB cable
//   node scripts/build-app.mjs pages      only the pages
//   node scripts/build-app.mjs website    the app file for the own website, with its number beside it. Needs the same as store
//   node scripts/build-app.mjs store      the file for Google Play. Needs APP_API_URL and the key of the shop, see docs/GO_LIVE.md
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'

const root = resolve(import.meta.dirname, '..')
const [, , what = 'test'] = process.argv

function run(command, args, options = {}) {
  const { status } = spawnSync(command, args, { cwd: root, stdio: 'inherit', ...options, env: { ...process.env, ...options.env } })
  if (status !== 0) process.exit(status ?? 1)
}

/** Where a tool is. Set the variable if it lies elsewhere. */
function tool(variable, places, name) {
  const found = [process.env[variable], ...places].find((place) => place && existsSync(place))
  if (!found) throw new Error(`${name} was not found. Set ${variable} to its folder.`)
  return found
}

const isForPeople = what === 'store' || what === 'website'
if (isForPeople) {
  const missing = ['APP_KEY_FILE', 'APP_KEY_FILE_PASSWORD', 'APP_KEY_NAME', 'APP_KEY_PASSWORD'].filter((name) => !process.env[name])
  if (!/^https:\/\/[^/]+\.[^/]+\/api\/v1$/.test(process.env.APP_API_URL ?? '')) missing.unshift('APP_API_URL (https://…/api/v1)')
  if (missing.length) {
    console.log(`Not built. Please set: ${missing.join(', ')}`)
    process.exit(1)
  }
}

rmSync(join(root, 'out-app'), { recursive: true, force: true })
run(process.execPath, [join(root, 'node_modules/next/dist/bin/next'), 'build'], {
  env: {
    BUILD_FOR: 'app',
    NEXT_TELEMETRY_DISABLED: '1',
    NEXT_PUBLIC_API_URL: process.env.APP_API_URL ?? 'http://localhost:8090/api/v1',
    // Where the app file lies. Without APP_SITE_URL the website passes /api/v1 on to the backend, so it has the same address
    // An app from Google Play may only be updated there
    NEXT_PUBLIC_SITE_URL: what === 'store' ? '' : (process.env.APP_SITE_URL ?? (process.env.APP_API_URL ? new URL(process.env.APP_API_URL).origin : 'http://localhost:3000')).replace(/\/+$/, ''),
    NEXT_PUBLIC_PUSH: existsSync(join(root, 'android/app/google-services.json')) ? 'true' : 'false'
  }
})
// The app file of the website must not lie inside the next app
for (const end of ['apk', 'json']) rmSync(join(root, `out-app/ironman.${end}`), { force: true })
const filesIn = (folder) => readdirSync(folder, { recursive: true }).map((file) => join(folder, file)).filter((file) => statSync(file).isFile())

// On Windows Next.js makes folders where the pages ask for one file with dots: __next.a/b/__PAGE__.txt for __next.a.b.__PAGE__.txt
for (const file of filesIn(join(root, 'out-app')).filter((path) => path.endsWith(`${sep}__PAGE__.txt`))) {
  let first = dirname(file)
  while (!first.split(sep).at(-1).startsWith('__next.')) first = dirname(first)
  const page = dirname(first)
  renameSync(file, join(page, relative(page, file).replaceAll(sep, '.')))
}
for (const folder of readdirSync(join(root, 'out-app'), { recursive: true, withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name.startsWith('__next.'))) {
  rmSync(join(folder.parentPath, folder.name), { recursive: true })
}

const files = filesIn(join(root, 'out-app'))
const size = files.reduce((sum, file) => sum + gzipSync(readFileSync(file)).length, 0)
console.log(`Pages of the app: ${files.length} files, ${(size / 1024 / 1024).toFixed(2)} MB compressed`)

if (what !== 'pages') {
  const node = tool('NODE_24', ['E:/Nodejs/node-v24.24.0-win-x64/node.exe'], 'Node 24')
  const java = tool('JAVA_21', ['C:/Users/User/.jdks/ms-21.0.10', process.env.JAVA_HOME], 'Java 21')
  const android = tool('ANDROID_HOME', ['E:/Android/sdk'], 'The Android SDK')
  run(node, [join(root, 'node_modules/@capacitor/cli/bin/capacitor'), 'sync', 'android'])
  const windows = process.platform === 'win32'
  run(windows ? '.\\gradlew.bat' : './gradlew', [what === 'store' ? 'bundleRelease' : what === 'website' ? 'assembleRelease' : 'assembleDebug', '--console=plain', '-q'], {
    cwd: join(root, 'android'),
    shell: windows,
    env: { JAVA_HOME: java, ANDROID_HOME: android }
  })
  if (what === 'website') {
    const file = join(root, 'public/ironman.apk')
    copyFileSync(join(root, 'android/app/build/outputs/apk/release/app-release.apk'), file)
    writeFileSync(join(root, 'public/ironman.json'), JSON.stringify({ version: JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version, size: statSync(file).size }) + '\n')
  }
  console.log(what === 'website' ? 'For the website: public/ironman.apk and public/ironman.json. Now build the website' : what === 'store' ? 'For Google Play: android/app/build/outputs/bundle/release/app-release.aab' : 'Test app: android/app/build/outputs/apk/debug/app-debug.apk')
}
