import { connectSite, type SiteSession, type SitePayload } from './client/site-connection.ts'
import { prepareSite, type SiteInput } from './client/input.ts'
import { siteLabel, siteOrigin } from './shared/files.ts'
import { sitePreviewBoot } from './shared/site-preview.ts'

export { prepareSite, type SiteInput }
export {
  connectSite,
  type SiteSession,
  type SitePayload,
  type SiteState,
  type SiteFailure,
} from './client/site-connection.ts'
export { sitePreviewBoot, type SitePreviewManifest } from './shared/site-preview.ts'
export {
  siteLabel,
  siteOrigin,
  sitePage,
  sitePlan,
  siteVersion,
  maxSiteBytes,
  maxSiteFiles,
  SiteArchiveError,
} from './shared/files.ts'

export const sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-downloads'

export function supported(origin?: string) {
  return (
    !!siteOrigin(origin, 'a'.repeat(32)) &&
    globalThis.isSecureContext === true &&
    !!globalThis.navigator &&
    'serviceWorker' in navigator &&
    typeof MessageChannel !== 'undefined'
  )
}

/** Open synchronously during a click so the browser permits the tab. */
export function openInNewTab(origin: string, prepare: () => Promise<SitePayload>, entry?: string) {
  const src = origin + sitePreviewBoot
  const popup = window.open(src, '_blank')
  if (!popup) return false
  const session = connectSite(
    { contentWindow: popup, src },
    origin,
    { source: null, entry },
    prepare,
    () => {
      if (session.state.status === 'loading') return
      if (session.state.status === 'failed') popup.close()
      close()
    },
  )
  const poll = setInterval(() => {
    if (popup.closed) close()
  }, 1000)
  function close() {
    clearInterval(poll)
    session.dispose()
  }
  return true
}

/** A single preview frame. Reuse its origin only for versions of the same site. */
export class Whiteboard extends EventTarget {
  private readonly options
  private frame?: HTMLIFrameElement
  private origin?: string
  private session?: SiteSession<SiteInput>
  private input?: SiteInput

  constructor(options: { origin: string; id: string }) {
    super()
    this.options = options
  }

  get state() {
    return this.session?.state
  }
  get location() {
    return this.session?.location
  }

  async mount(container: HTMLElement) {
    this.dispose()
    if (!supported(this.options.origin)) throw new Error('Whiteboard is unavailable')
    const frame = document.createElement('iframe')
    this.frame = frame
    const label = await siteLabel(location.origin, this.options.id)
    if (this.frame !== frame) return
    this.origin = siteOrigin(this.options.origin, label)!
    frame.setAttribute('sandbox', sandbox)
    frame.referrerPolicy = 'no-referrer'
    frame.title = 'Whiteboard'
    container.append(frame)
  }

  open(input: SiteInput) {
    if (!this.frame || !this.origin) throw new Error('Mount Whiteboard before opening a site')
    this.input = input
    if (this.session) this.session.update(input, input.entry)
    else {
      this.session = connectSite(
        this.frame,
        this.origin,
        { source: input, entry: input.entry },
        prepareSite,
        () => this.dispatchEvent(new Event('change')),
      )
      this.frame.src = this.origin + sitePreviewBoot
    }
  }

  openInNewTab() {
    const input = this.input
    return (
      !!this.origin && !!input && openInNewTab(this.origin, () => prepareSite(input), input.entry)
    )
  }
  back() {
    this.session?.back()
  }
  forward() {
    this.session?.forward()
  }
  reload() {
    this.session?.reload()
  }
  retry() {
    this.session?.retry()
  }
  dispose() {
    this.session?.dispose()
    this.frame?.remove()
    this.session = this.input = this.frame = this.origin = undefined
  }
}
