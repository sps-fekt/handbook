<!-- What changed in the Czech page since its translation was last updated, in
     the editor beside the translation (EditorFile.vue): the Czech Markdown as
     it is now, the words removed since struck out and the words added marked
     (server/routes/editor/changes.get.ts). Word by word, as a paragraph is one
     line and often only a word of it changes. -->
<script setup lang="ts">
import { diffWordsWithSpace } from 'diff'

const props = defineProps<{ before: string, after: string, since: { date: string } }>()
const { t, locale } = useI18n()
const parts = computed(() => diffWordsWithSpace(props.before, props.after))
const date = computed(() => new Date(props.since.date).toLocaleDateString(locale.value, { dateStyle: 'long' }))
</script>

<template>
  <div class="flex flex-col gap-3">
    <p class="text-sm text-muted">
      {{ t('editor.changesSince', { date }) }}
    </p>
    <!-- One line: inside <pre> the whitespace between tags would show. -->
    <pre class="font-mono text-sm leading-6 break-words whitespace-pre-wrap"><template v-for="(part, i) in parts" :key="i"><del v-if="part.removed" class="rounded-sm bg-error/15 text-error decoration-error/70">{{ part.value }}</del><ins v-else-if="part.added" class="rounded-sm bg-success/15 text-success no-underline">{{ part.value }}</ins><template v-else>{{ part.value }}</template></template></pre>
  </div>
</template>
