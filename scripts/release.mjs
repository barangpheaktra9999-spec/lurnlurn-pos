// Usage: npm run release -- 2.1.0 "https://your-host.com/downloads" "What is new (English)" "អ្វីថ្មី (Khmer)"
// 1) bumps the version in package.json and android/app/build.gradle (versionCode +1, REQUIRED by Android for updates)
// 2) writes releases/version.json - upload this file to the SAME place as your APK
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const [version, baseUrl, en = '', km = ''] = process.argv.slice(2)
if (!/^\d+\.\d+\.\d+$/.test(version || '') || !/^https:\/\//.test(baseUrl || '')) {
  console.error('Usage: npm run release -- <x.y.z> <https://download-folder-url> ["notes EN"] ["notes KM"]')
  process.exit(1)
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
pkg.version = version
writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let gradle = readFileSync('android/app/build.gradle', 'utf8')
const code = Number(/versionCode (\d+)/.exec(gradle)[1]) + 1
gradle = gradle.replace(/versionCode \d+/, `versionCode ${code}`).replace(/versionName "[^"]*"/, `versionName "${version}"`)
writeFileSync('android/app/build.gradle', gradle)

const apkName = `LurnLurn-POS-${version}.apk`
mkdirSync('releases', { recursive: true })
writeFileSync('releases/version.json', JSON.stringify({
  version,
  apkUrl: baseUrl.replace(/\/$/, '') + '/' + apkName,
  notes: { en, km },
  mandatory: false,
  released: new Date().toISOString().slice(0, 10),
}, null, 2) + '\n')

console.log(`Version ${version} (versionCode ${code}) ready.
Next:
  1. npm run android:apk
  2. copy android/app/build/outputs/apk/debug/app-debug.apk to releases/${apkName}
  3. upload releases/${apkName} AND releases/version.json to ${baseUrl}`)
