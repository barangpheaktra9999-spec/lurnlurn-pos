// One command to release a new version to all users:
//   npm run ship -- 2.2.0 "English notes" "ចំណាំជាភាសាខ្មែរ"
//   npm run ship -- 2.2.0 "notes" "notes" --dry-run     (builds only; commits, pushes and publishes nothing)
//
// It: checks the tests -> bumps the version -> builds the APK -> commits and pushes the source
//     -> creates the GitHub release (tag vX.Y.Z) with the APK + version.json -> checks the public link.
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, copyFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const OWNER = 'barangpheaktra9999-spec'
const REPO = 'lurnlurn-pos'
const args = process.argv.slice(2).filter((a) => a !== '--dry-run')
const dry = process.argv.includes('--dry-run')
const [version, en = '', km = ''] = args

const log = (m) => console.log('\n▶ ' + m)
const die = (m) => { console.error('✖ ' + m); process.exit(1) }
const run = (cmd, a, opts = {}) => {
  const r = spawnSync(cmd, a, { stdio: 'inherit', ...opts })
  if (r.status !== 0) die(`${cmd} ${a.join(' ')} failed`)
}

if (!/^\d+\.\d+\.\d+$/.test(version || '')) die('Usage: npm run ship -- <x.y.z> "English notes" "Khmer notes" [--dry-run]')
const current = JSON.parse(readFileSync('package.json', 'utf8')).version
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0 }
if (cmp(version, current) <= 0) die(`Version must be higher than the current ${current}`)

const base = `https://github.com/${OWNER}/${REPO}`
const updateUrl = `${base}/releases/latest/download/version.json`
const apkName = `LurnLurn-POS-${version}.apk`

log('Running tests')
run('npm', ['test'])

log(`Bumping version ${current} -> ${version}`)
run('node', ['scripts/release.mjs', version, `${base}/releases/download/v${version}`, en, km])

log('Building the web app')
run('npm', ['run', 'build'], { env: { ...process.env, VITE_UPDATE_URL: updateUrl } })
run('npx', ['cap', 'sync', 'android'])

log('Building the APK (signed with ~/.android/debug.keystore - always build on this computer)')
if (!existsSync(join(homedir(), '.android', 'debug.keystore'))) die('~/.android/debug.keystore is missing: a new key would NOT be able to update installed apps')
run('./gradlew', ['assembleDebug', '--no-daemon', '-q'], {
  cwd: 'android',
  env: { ...process.env, JAVA_HOME: join(homedir(), 'android-tools/jdk'), ANDROID_HOME: join(homedir(), 'android-tools/sdk') },
})
copyFileSync('android/app/build/outputs/apk/debug/app-debug.apk', `releases/${apkName}`)
console.log(`APK ready: releases/${apkName}`)

if (dry) {
  console.log('\n✔ Dry run finished. Nothing was committed, pushed or published.')
  console.log('  (package.json, build.gradle and releases/version.json were bumped locally: undo with git checkout if unwanted)')
  process.exit(0)
}

log('Committing and pushing the source code')
run('git', ['add', '-A'])
run('git', ['commit', '-m', `Release ${version}\n\n${en}\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`])
run('git', ['push', 'origin', 'main'])

log('Creating the GitHub release')
// the token is the one git already saved for github.com (you created it for this repo)
const cred = execFileSync('git', ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8' })
const token = /password=(.+)/.exec(cred)?.[1]?.trim()
if (!token) die('No saved GitHub token. Run: git push (and sign in once)')
const api = async (url, init = {}) => {
  const res = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'lurnlurn-ship', ...init.headers } })
  if (!res.ok) die(`GitHub said ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return res.json()
}
const rel = await api(`https://api.github.com/repos/${OWNER}/${REPO}/releases`, {
  method: 'POST',
  body: JSON.stringify({ tag_name: `v${version}`, target_commitish: 'main', name: `LurnLurn POS ${version}`, body: `${en}\n\n${km}`, draft: false, prerelease: false }),
})
for (const [file, type] of [[`releases/${apkName}`, 'application/vnd.android.package-archive'], ['releases/version.json', 'application/json']]) {
  const name = file.split('/').pop()
  await api(`${rel.upload_url.replace(/\{.*$/, '')}?name=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'Content-Type': type }, body: readFileSync(file) })
  console.log('uploaded', name)
}

log('Checking the public update link')
const live = await (await fetch(`${updateUrl}?t=${Date.now()}`)).json().catch(() => null)
if (live?.version !== version) die(`Public version.json says ${live?.version}, expected ${version}. Check ${base}/releases`)
const head = await fetch(live.apkUrl, { method: 'HEAD' })
if (!head.ok) die(`APK link returned ${head.status}`)
console.log(`\n✔ Version ${version} is live. Users will see the update banner next time they open the app online.\n  ${base}/releases/tag/v${version}`)
