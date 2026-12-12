import test from 'node:test'
import assert from 'node:assert/strict'
import { compareVersions, parseVersion, validateManifest, checkForUpdate } from './update.js'

test('version compare', () => {
  assert.equal(compareVersions('2.10.0', '2.9.9'), 1)
  assert.equal(compareVersions('2.0.0', '2.0.0'), 0)
  assert.equal(compareVersions('1.9.9', '2.0.0'), -1)
  assert.equal(parseVersion('2.0'), null)
  assert.equal(parseVersion('2.0.0-beta'), null)
})
test('manifest validation', () => {
  const ok = validateManifest({ version: '2.1.0', apkUrl: 'https://x.com/a.apk', notes: { en: 'hi' } })
  assert.equal(ok.version, '2.1.0'); assert.equal(ok.mandatory, false)
  assert.throws(() => validateManifest({ version: '2.1.0', apkUrl: 'http://x.com/a.apk' }))
  assert.throws(() => validateManifest({ version: '2.1.0', apkUrl: 'javascript:alert(1)' }))
  assert.throws(() => validateManifest({ version: 'abc', apkUrl: 'https://x.com/a.apk' }))
})
test('checkForUpdate with a fake fetch', async () => {
  const good = async () => ({ ok: true, json: async () => ({ version: '2.1.0', apkUrl: 'https://x.com/a.apk' }) })
  const r = await checkForUpdate('https://x.com/version.json', '2.0.0', good)
  assert.equal(r.ok, true); assert.equal(r.available, true)
  assert.equal((await checkForUpdate('https://x.com/version.json', '2.1.0', good)).available, false)
  const down = async () => { throw new TypeError('network') }
  assert.deepEqual(await checkForUpdate('https://x.com/version.json', '2.0.0', down), { ok: false, reason: 'offline' })
  assert.equal((await checkForUpdate('http://x.com/version.json', '2.0.0', good)).reason, 'url')
  assert.equal((await checkForUpdate('', '2.0.0', good)).reason, 'url')
})
