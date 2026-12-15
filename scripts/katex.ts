// Only woff2 fonts are needed by the Markdown renderer.

/** The stylesheet KaTeX ships, minified or not. */
export const katexStylesheet = /katex[\\/]dist[\\/]katex(\.min)?\.css$/

/** Every supported browser reads woff2; KaTeX's woff and ttf fallbacks are dropped so builds do
 * not emit them. */
export const woff2Only = (css: string) =>
  css.replace(/,url\([^)]+\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g, '')
