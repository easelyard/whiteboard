import { strToU8, zipSync } from 'fflate'
import {
  listSite,
  maxSiteBytes,
  maxSiteFiles,
  siteEntry,
  siteLayout,
  SiteArchiveError,
} from '../shared/files.ts'
import type { SitePayload } from './site-connection.ts'

export type SiteInput = { title?: string; version?: string; entry?: string } & (
  { files: Record<string, string | Uint8Array> } | { archive: Blob | Uint8Array }
)

export async function prepareSite(input: SiteInput): Promise<SitePayload> {
  let archive: Blob
  if ('files' in input) {
    const files: Record<string, Uint8Array> = Object.create(null)
    let size = 0
    const entries = Object.entries(input.files)
    if (entries.length > maxSiteFiles) throw new SiteArchiveError('large')
    for (const [path, value] of entries) {
      if (!siteEntry(path)) throw new SiteArchiveError('unreadable')
      const bytes = typeof value === 'string' ? strToU8(value) : value
      size += bytes.byteLength
      if (size > maxSiteBytes) throw new SiteArchiveError('large')
      files[path] = bytes
    }
    archive = new Blob([zipSync(files, { level: 0, mtime: new Date(2000, 0, 1) })])
  } else {
    archive =
      input.archive instanceof Blob ? input.archive : new Blob([new Uint8Array(input.archive)])
  }
  if (archive.size > maxSiteBytes) throw new SiteArchiveError('large')
  const bytes = await archive.arrayBuffer()
  const entries = await listSite(new Uint8Array(bytes))
  const layout = siteLayout(entries.map(({ name }) => name))
  if (!layout) throw new SiteArchiveError('empty')
  const version =
    input.version ?? new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex()
  const prefix = layout.root ? layout.root + '/' : ''
  return {
    manifest: {
      version,
      title: input.title ?? 'Whiteboard',
      kind: 'archive',
      root: layout.root,
      entry: input.entry ?? layout.entry,
      total: archive.size,
      files: entries.map(({ name, size }) => ({
        path: name.slice(prefix.length),
        entry: name,
        size,
      })),
    },
    open: async () => ({ body: archive.stream(), size: archive.size }),
  }
}
