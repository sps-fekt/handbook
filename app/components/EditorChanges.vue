<!-- What changed in the Czech page, in the editor beside its translation
     (EditorFile.vue): since the translation was last updated (with `since`,
     server/routes/editor/changes.get.ts), or the change being translated. The
     Czech Markdown as it is now, the words removed struck out and the words
     added marked. Word by word, as a paragraph is one line and often only a
     word of it changes. -->
<script setup lang="ts">
import { diffWordsWithSpace } from 'diff'

const props = defineProps<{ before: string, after: string, since?: { date: string } }>()
const { t, locale } = useI18n()
const parts = computed(() => diffWordsWithSpace(props.before, props.after))
const date = computed(() => props.since && new Date(props.since.date).toLocaleDateString(locale.value, { dateStyle: 'long' }))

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
  <div ref="root" class="flex flex-col gap-3">
    <p class="text-sm text-muted">
      {{ date ? t('editor.changesSince', { date }) : t('editor.yourChanges') }}
    </p>
    <!-- One line: inside <pre> the whitespace between tags would show. -->
    <pre class="font-mono text-sm leading-6 break-words whitespace-pre-wrap"><template v-for="(part, i) in parts" :key="i"><del v-if="part.removed" class="rounded-sm bg-error/15 text-error decoration-error/70">{{ part.value }}</del><ins v-else-if="part.added" class="rounded-sm bg-success/15 text-success no-underline">{{ part.value }}</ins><template v-else>{{ part.value }}</template></template></pre>
  </div>
</template>
