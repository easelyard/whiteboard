import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import mime from 'mime'
import { frameAncestors } from '../src/runtime/ancestors.ts'

const sdk = await build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  format: 'esm',
  write: false,
})
const client = 'http://localhost:5179'
if (!frameAncestors().includes('http://localhost:*'))
  throw Error('Use the default local build for the playground')
createServer(async (request, response) => {
  const host = request.headers.host
  const url = new URL(request.url ?? '/', client)
  if (host === 'localhost:5179') {
    if (url.pathname === '/sdk.js')
      return response
        .writeHead(200, { 'Content-Type': 'text/javascript' })
        .end(sdk.outputFiles[0].contents)
    if (url.pathname === '/')
      return response
        .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        .end(await readFile('playground/index.html'))
  }
  if (!/^[a-z2-7]{32}\.localhost:5179$/.test(host ?? '')) return response.writeHead(404).end()
  const path = url.pathname
  if (path.startsWith('/__canvas__/')) {
    const file = await readFile('dist/runtime' + path).catch(() => undefined)
    if (file)
      return response
        .writeHead(200, {
          'Content-Type': mime.getType(path) ?? 'application/octet-stream',
          'Service-Worker-Allowed': '/',
          'Cache-Control': 'no-store',
          'Content-Security-Policy': 'frame-ancestors ' + client,
        })
        .end(file)
  }
  response
    .writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
    .end(await readFile('dist/runtime/404.html'))
}).listen(5179, '127.0.0.1', () => console.log(client))
