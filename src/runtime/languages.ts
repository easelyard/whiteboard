import type { LanguageRegistration, ThemeRegistration } from 'shiki/core'
import { bundledLanguagesInfo } from 'shiki/langs'

export interface HighlightThemes {
  light: ThemeRegistration
  dark: ThemeRegistration
}

const grammars = new Map(bundledLanguagesInfo.map((language) => [language.id, language]))
/** Every id and alias Shiki names a language by, lowercased, so a fence is read as written. */
const names = new Map<string, string>()
for (const language of bundledLanguagesInfo) {
  names.set(language.id, language.id)
  for (const alias of language.aliases ?? []) names.set(alias.toLowerCase(), language.id)
}

function named(name: string): string | undefined {
  const language = names.get(name)
  return language && grammars.has(language) ? language : undefined
}

/** The language a fence names, as its author writes it: `kt`, `c++`, `bash`. */
export function languageOfFence(name: string): string | undefined {
  return named(name.trim().toLowerCase())
}

let themes: Promise<HighlightThemes> | undefined
/** GitHub's light and dark grammars, loaded once; they are what the site preview has always used. */
export function highlightThemes(): Promise<HighlightThemes> {
  if (themes) return themes
  const loaded = Promise.all([
    import('shiki/themes/github-light.mjs'),
    import('shiki/themes/github-dark.mjs'),
  ]).then(([light, dark]) => ({ light: light.default, dark: dark.default }))
  themes = loaded
  loaded.catch(() => {
    themes = undefined
  })
  return loaded
}

const loads = new Map<string, Promise<LanguageRegistration[]>>()
/** A grammar, loaded once however many readers ask for it. */
export function loadGrammar(language: string): Promise<LanguageRegistration[]> {
  const info = grammars.get(language)
  if (!info) return Promise.reject(new Error(`No grammar for ${language}`))
  const loaded = loads.get(language)
  if (loaded) return loaded
  const load = info.import().then((module) => module.default)
  loads.set(language, load)
  load.catch(() => loads.delete(language))
  return load
}
