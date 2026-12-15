# Easelyard™ Whiteboard

Run a static site from files or a ZIP in an isolated browser origin. The host page
sends a manifest and, on a cache miss, a ZIP over a MessageChannel. The runtime
keeps the site in browser Cache Storage. Its service worker answers requests
for files, byte ranges, directory listings and Markdown pages. The runtime
server only needs to serve static files.

## Try it

Use Node.js 26.8+ and npm. Run `npm ci`, `npm run build` and
`npm run playground`. Open http://localhost:5179 in a browser that resolves
wildcard localhost names. Edit the HTML or open a ZIP. Use trusted examples.
The playground binds to loopback. Run `npm run check` for types and tests.

## Embed

Run `npm pack` in this repository and install the resulting local tarball
in a browser project with a bundler. Serve the runtime separately as described below.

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
