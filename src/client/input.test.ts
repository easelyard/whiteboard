import { test } from 'node:test'
import assert from 'node:assert/strict'
import { prepareSite, supported } from '../index.ts'
test('a file map and its ZIP agree on paths, content and version', async () => {
  const files = { 'docs/index.html': 'Hello', 'docs/pixel.bin': new Uint8Array([0, 255]) }
  const site = await prepareSite({ files })
  const archive = await new Response((await site.open()).body).blob()
  const zip = await prepareSite({ archive })
  assert.equal(zip.manifest.entry, '/index.html')
  assert.deepEqual(
    zip.manifest.files.map((f) => f.path),
    ['index.html', 'pixel.bin'],
  )
  assert.equal(site.manifest.version, zip.manifest.version)
  assert.equal((await prepareSite({ files })).manifest.version, site.manifest.version)
  assert.notEqual(
    (await prepareSite({ files: { ...files, 'docs/index.html': 'Bye' } })).manifest.version,
    site.manifest.version,
  )
})
test('an invalid path, empty input or corrupt ZIP cannot become a site', async () => {
  await assert.rejects(prepareSite({ files: { '../index.html': 'a' } }), /unreadable/)
  await assert.rejects(prepareSite({ files: {} }), /empty/)
  await assert.rejects(prepareSite({ archive: new Blob(['bad']) }), /unreadable/)
  assert.equal(supported(), false)
  assert.equal(supported('https://{id}.preview.example'), false)
})
