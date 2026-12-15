import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultAncestors, frameAncestors, originAllowed } from './ancestors.ts'

test('the default list is loopback only for development', () => {
  assert.deepEqual(frameAncestors(), defaultAncestors)
  assert.deepEqual(frameAncestors('  '), defaultAncestors)
  assert.deepEqual(frameAncestors('https://a.example  http://localhost:*'), [
    'https://a.example',
    'http://localhost:*',
  ])
  for (const invalid of ['a.example', "'self'", 'https://a.example/path', 'https://*', '*'])
    assert.throws(() => frameAncestors(invalid), /Invalid frame ancestor/u, invalid)
})

test('an origin is allowed only as frame-ancestors would allow it, scheme for scheme', () => {
  const allowed = (origin: string) =>
    originAllowed(origin, [
      ...defaultAncestors,
      'https://editor.example',
      'https://second.example',
      'https://host.example',
      'https://*.host.example',
    ])
  for (const origin of [
    'https://editor.example',
    'https://second.example',
    'https://host.example',
    'https://feat-x.host.example',
    'https://a.b.host.example',
    'https://127.0.0.1:5173',
    'http://127.0.0.1:3010',
    'http://localhost:5173',
    'http://localhost',
  ])
    assert(allowed(origin), origin)
  for (const origin of [
    'http://editor.example',
    'https://editor.example:8443',
    'https://evil.editor.example',
    'https://editor.example.evil.example',
    'https://evilhost.example',
    'https://localhost:5173',
    'http://127.0.0.2:3010',
    'https://editor.example/',
    'null',
    '',
  ])
    assert(!allowed(origin), origin)
})
