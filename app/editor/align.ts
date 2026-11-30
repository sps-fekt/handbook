// Which line of a translation goes with which line of the Czech page, for the
// editor's Czech changes pane to scroll along with the translation
// (EditorChanges.vue, scroll-sync.ts). The words differ, the structure
// doesn't: each line is reduced to its kind (a heading and its level, a list
// item, an image, a component, a frontmatter key, a paragraph, a blank line),
// and the two sequences of kinds are lined up as a diff lines up text. A line
// only one of them has (Czech added since, not translated yet) has no match.
import { diffArrays } from 'diff'

function kinds(text: string) {
  let frontmatter = false
  return text.split('\n').map((line, i) => {
    if (/^---\s*$/.test(line)) {
      frontmatter = i === 0
      return '---'
    }
    if (frontmatter) return `key:${line.match(/^\s*([\w-]+):/)?.[1] ?? ''}`
    if (!line.trim()) return ''
    const heading = line.match(/^(#{1,6})\s/)
    if (heading) return `h${heading[1]!.length}`
    // Components keep their names in every language: good anchors.
    const component = line.match(/^\s*(:{2,}[\w-]*)/)
    if (component) return component[1]!
    if (/^\s*([-*+]|\d+\.)\s/.test(line)) return 'li'
    if (/^\s*>/.test(line)) return '>'
    if (/^\s*!\[/.test(line)) return 'img'
    if (/^\s*```/.test(line)) return '```'
    if (/^\s*\|/.test(line)) return '|'
    return 'p'
  })
}

/** For each line of the Czech text, the translation's line that goes with it, if any. */
export function alignLines(czech: string, translation: string) {
  const matched: (number | undefined)[] = []
  let j = 0
  for (const part of diffArrays(kinds(czech), kinds(translation))) {
    const count = part.value.length
    if (part.added) j += count
    else if (part.removed) matched.push(...Array.from({ length: count }, () => undefined))
    else {
      for (let k = 0; k < count; k++) matched.push(j + k)
      j += count
    }
  }
  return matched
}
