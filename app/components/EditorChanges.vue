<!-- What changed in the Czech page, in the editor beside its translation
     (EditorFile.vue): since the translation was last updated (with `since`,
     server/routes/editor/changes.get.ts; for an up-to-date one too, `upToDate`,
     to read it beside the Czech), or the change being translated. The
     Czech Markdown as it is now, the words removed struck out and the words
     added marked. Word by word, as a paragraph is one line and often only a
     word of it changes. Each line carries the translation's line that goes
     with it (data-line, editor/align.ts), for the pane to scroll along with
     the translation as the preview does with its page (editor/scroll-sync.ts). -->
<script setup lang="ts">
import { diffWordsWithSpace } from 'diff'
import { alignLines } from '~/editor/align'

const props = defineProps<{ before: string, after: string, since?: { date: string }, upToDate?: boolean, translation: string }>()
const emit = defineEmits<{ preview: [] }>()
const { t, locale } = useI18n()
const date = computed(() => props.since && new Date(props.since.date).toLocaleDateString(locale.value, { dateStyle: 'long' }))
const changed = computed(() => props.before !== props.after)
// Against the last translation: whether it's up to date, and what changed
// since. Up to date with changes: only ones Lunaria leaves out ("fix typo").
const subtitle = computed(() => {
  if (!date.value) return t('editor.yourChanges')
  if (!changed.value) return t('editor.unchangedSince', { date: date.value })
  return t(props.upToDate ? 'editor.minorChangesSince' : 'editor.changesSince', { date: date.value })
})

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
const text = useTemplateRef<HTMLElement>('text')
onMounted(() => {
  const first = text.value?.querySelector('del, ins')
  const pane = text.value?.parentElement?.parentElement
  if (!first || !pane) return
  pane.scrollTop += first.getBoundingClientRect().top - pane.getBoundingClientRect().top - pane.clientHeight / 3
})
</script>

<template>
  <div class="flex flex-col gap-3">
    <!-- What this is, not the preview: stays at the top of the pane, with the
         way back to the preview. -->
    <div data-pane-header class="sticky top-0 z-10 -mx-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-warning/30 bg-default/95 px-4 py-2 backdrop-blur">
      <UIcon name="i-lucide-file-diff" class="size-4 shrink-0 text-warning" />
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-2">
          <h2 class="text-sm font-semibold text-highlighted">
            {{ t('editor.changes') }}
          </h2>
          <!-- In the file list's colours (EditorFiles.vue). -->
          <UBadge
            v-if="since"
            :label="t(upToDate ? 'editor.statusUpToDate' : 'editor.statusOutdated')"
            :icon="upToDate ? 'i-lucide-check' : 'i-lucide-clock-alert'"
            :color="upToDate ? 'success' : 'warning'"
            variant="subtle"
            size="sm"
          />
        </div>
        <p class="text-xs text-muted">
          {{ subtitle }}
        </p>
      </div>
      <span v-if="changed" class="flex items-center gap-1.5 font-mono text-xs">
        <del class="rounded-sm bg-error/15 px-1 text-error decoration-error/70">{{ t('editor.removed') }}</del>
        <ins class="rounded-sm bg-success/15 px-1 text-success no-underline">{{ t('editor.added') }}</ins>
      </span>
      <UButton icon="i-lucide-eye" :label="t('editor.preview')" :title="t('editor.showPreview')" color="neutral" variant="outline" size="xs" @click="emit('preview')" />
    </div>
    <div ref="text" class="font-mono text-sm leading-6 break-words whitespace-pre-wrap">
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
  </div>
</template>
