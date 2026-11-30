/** A language's name in the reader's language, e.g. "Angličtina" / "English". */
export function languageName(lang: string, locale: string) {
  const name = new Intl.DisplayNames([locale], { type: 'language' }).of(lang) ?? lang
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1)
}
