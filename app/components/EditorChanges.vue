<!-- What changed in the Czech page, in the editor beside its translation
     (EditorFile.vue, its header EditorChangesHeader.vue): since the translation
     was last updated (server/routes/editor/changes.get.ts; for an up-to-date
     one the Czech page beside it), or the change being translated. The Czech
     Markdown as it is now, the words removed struck out and the words added
     marked. Word by word, as a paragraph is one line and often only a word of
     it changes. Each line carries the translation's line that goes with it
     (data-line, editor/align.ts), for the pane to scroll along with the
     translation as the preview does with its page (editor/scroll-sync.ts). -->
<script setup lang="ts">
import { diffWordsWithSpace } from 'diff'
import { alignLines } from '~/editor/align'

const props = defineProps<{ before: string, after: string, translation: string }>()

// The text in rows: the Czech text's lines, and the lines removed from it. A
// row that starts a line of the Czech text has its number (`czech`).
type Segment = { text: string, kind?: 'added' | 'removed' }
const rows = computed(() => {
  const rows: { segments: Segment[], czech?: number }[] = [{ segments: [], czech: 0 }]
  let line = 0
  for (const part of diffWordsWithSpace(props.before, props.after)) {
    const kind = part.added ? 'added' : part.removed ? 'removed' : undefined
    part.value.split('\n').forEach((text, i) => {
      if (i > 0) rows.push({ segments: [], czech: part.removed ? undefined : ++line })
      if (text) rows.at(-1)!.segments.push({ text, kind })
    })
  }
  return rows
})
const translationLines = computed(() => alignLines(props.after, props.translation))

// Opens at the first change, a third down the pane (where it scrolls: on wide screens).
const root = useTemplateRef<HTMLElement>('root')
onMounted(() => {
  const first = root.value?.querySelector('del, ins')
  const pane = root.value?.parentElement
  if (!first || !pane) return
  pane.scrollTop += first.getBoundingClientRect().top - pane.getBoundingClientRect().top - pane.clientHeight / 3
})
</script>

<template>
  <div ref="root" class="font-mono text-sm leading-6 break-words whitespace-pre-wrap">
    <div
      v-for="(row, i) in rows"
      :key="i"
      :data-line="row.czech === undefined ? undefined : translationLines[row.czech]"
      class="min-h-6"
    >
      <template v-for="(segment, k) in row.segments" :key="k">
        <del v-if="segment.kind === 'removed'" class="rounded-sm bg-error/15 text-error decoration-error/70">{{ segment.text }}</del>
        <ins v-else-if="segment.kind === 'added'" class="rounded-sm bg-success/15 text-success no-underline">{{ segment.text }}</ins>
        <span v-else>{{ segment.text }}</span>
      </template>
    </div>
  </div>
</template>
