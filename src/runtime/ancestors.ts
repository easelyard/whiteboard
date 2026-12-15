// One list drives both the embedding policy and the boot page's message checks.
// Hosted runtimes must opt in to their frontend origins at build time.
export const defaultAncestors = ['https://127.0.0.1:*', 'http://127.0.0.1:*', 'http://localhost:*']

const connection = /^(https?):\/\/(\*\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)*)(?::(\*|\d{1,5}))?$/u

/**
 * The list given at build time as space-separated CSP host connections (`WHITEBOARD_ANCESTORS`),
 * else the default. Each must name a scheme and a host, with a `*.` subdomain wildcard and a port
 * or `*` for any port allowed.
 */
export function frameAncestors(value = ''): string[] {
  const list = value.trim() ? value.trim().split(/\s+/u) : defaultAncestors
  for (const item of list)
    if (!connection.test(item)) throw new Error(`Invalid frame ancestor: ${item}`)
  return list
}

/**
 * Whether a message's origin is one of the connections, matched as the browser matches
 * `frame-ancestors`, except that a scheme must match exactly: a wildcard host needs at least one
 * label before its suffix, and a connection without a port admits only the scheme's default port.
 */
export function originAllowed(origin: string, connections: readonly string[]): boolean {
  let url: URL
  try {
    url = new URL(origin)
  } catch {
    return false
  }
  if (url.origin !== origin) return false
  return connections.some((item) => {
    const [, scheme, wildcard, host, port] = connection.exec(item) || []
    if (!scheme || `${scheme}:` !== url.protocol) return false
    if (wildcard ? !url.hostname.endsWith(`.${host}`) : url.hostname !== host) return false
    return port === '*' || url.port === (port ?? '')
  })
}
