<p align="center">
  <img src="https://raw.githubusercontent.com/easelyard/whiteboard/main/assets/logo.svg" width="128" height="128" alt="">
</p>

<h1 align="center">Easelyard™ Whiteboard</h1>

<p align="center">Run static websites entirely in the browser, on isolated origins.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@easelyard/whiteboard"><img src="https://img.shields.io/npm/v/@easelyard/whiteboard?style=flat&amp;logo=npm&amp;logoColor=white&amp;color=E87945" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@easelyard/whiteboard"><img src="https://img.shields.io/npm/dm/@easelyard/whiteboard?style=flat&amp;logo=npm&amp;logoColor=white&amp;color=E9A56A" alt="Monthly downloads"></a>
  <a href="https://github.com/easelyard/whiteboard#embed"><img src="https://img.shields.io/badge/TypeScript-included-3178C6?style=flat&amp;logo=typescript&amp;logoColor=white&amp;color=3178C6" alt="TypeScript declarations included"></a>
  <a href="https://github.com/easelyard/whiteboard/blob/main/LICENSE"><img src="https://img.shields.io/github/license/easelyard/whiteboard?style=flat&amp;color=609966" alt="Apache-2.0 license"></a>
</p>

<p align="center">
  <a href="https://github.com/easelyard/whiteboard#try-it">Quick start</a> ·
  <a href="https://github.com/easelyard/whiteboard#embed">SDK</a> ·
  <a href="https://github.com/easelyard/whiteboard#host-the-runtime">Self-hosting</a> ·
  <a href="https://www.npmjs.com/package/@easelyard/whiteboard">npm</a>
</p>

Whiteboard accepts a set of files or a ZIP archive. The host page sends a
manifest and, on a cache miss, a ZIP over a MessageChannel. The runtime
keeps the site in browser Cache Storage. Its service worker answers requests
for files, byte ranges, directory listings and Markdown pages. The runtime
server only needs to serve static files.

## Try it

Use Node.js 26.8+ and npm. Run `npm ci`, `npm run build` and
`npm run playground`. Open http://localhost:5179 in a browser that resolves
wildcard localhost names. Edit the HTML or open a ZIP. Use trusted examples.
The playground binds to loopback. Run `npm run check` for types and tests.

## Embed

Install the SDK in your browser project and serve the runtime separately.

```sh
npm install @easelyard/whiteboard@0.0.1
```

```js
import { Whiteboard, supported } from '@easelyard/whiteboard'

const origin = 'https://{id}.preview.example.net'
if (supported(origin)) {
  const board = new Whiteboard({ origin, id: 'docs-42' })
  board.addEventListener('change', () => console.log(board.state, board.location))
  await board.mount(document.querySelector('#preview'))
  board.open({ files: { 'index.html': '<h1>Hello</h1>', 'style.css': 'h1 {color: teal}' } })
  // Alternatively, pass a File, Blob or Uint8Array.
  // board.open({ archive: file, entry: '/guide.html' })
}
```

Size the iframe with CSS. Use `back()`, `forward()`, `reload()`, `retry()`
and `openInNewTab()` from your controls. Call `dispose()` on unmount.
Use a stable unique id for each site. Versions of that site share an origin.
Use a fresh id when changing trust boundaries. The optional version string
must change with content. Otherwise the SDK hashes the archive. The default
entry is a single HTML page, index.html, index.md, README.md or a directory
listing. Limits are 10,000 entries and 256 MiB of declared uncompressed data.

For a host with its own iframe and archive endpoint, use `connectSite` with
a source, a lazy function returning a `SitePayload`, and a change listener.
The manifest names each original ZIP entry and its site path. The runtime
only requests the payload's stream when its version differs. Set the frame's
sandbox and referrer policy before loading `origin + sitePreviewBoot`.
The reserved `/__canvas__/` path and wire format keep existing sites usable.

## Host the runtime

1. Choose a dedicated domain with wildcard DNS and TLS. Keep it separate from
   your application, authentication cookies and other trusted services.
2. Build with the space-separated frontend origins permitted to embed it.
   The default accepts loopback development origins only.

   ```sh
   WHITEBOARD_ANCESTORS='https://editor.example.org' npm run build:runtime
   ```

3. Serve `dist/runtime/` on every first-level subdomain of the preview domain.
   Adapt [Nginx](examples/nginx.conf), [Caddy](examples/Caddyfile) or
   [Cloudflare](examples/cloudflare/wrangler.jsonc). For Cloudflare edit the
   zone and route, then run `npx wrangler deploy -c examples/cloudflare/wrangler.jsonc`.
   For other hosts mirror the generated `_headers` rules, including
   `Service-Worker-Allowed: /`, JS MIME types and the same frame ancestors.
   Serve the generated 404.html at unknown paths without redirecting.
4. Pass the wildcard template with a literal first label `{id}` to the SDK.
   HTTPS is required except for local development. Handle a failed state by
   offering the original files or a download. Storage policies may block previews.

Only configure a runtime you trust with the entire site. Previewed JavaScript
can make network requests. Cached sites are local to a browser storage partition
and may be evicted. A preview URL alone does not distribute the site to others.

Licensed under Apache-2.0. See [NOTICE](NOTICE) for provenance.
