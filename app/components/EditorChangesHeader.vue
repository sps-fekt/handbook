<!-- The Czech changes pane's header (EditorChanges.vue, EditorFile.vue): what
     they're against and whether the translation is up to date, a legend, and
     the way back to the preview. -->
<script setup lang="ts">
const props = defineProps<{ before: string, after: string, since?: { date: string }, upToDate?: boolean }>()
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
</script>

<template>
  <EditorPaneHeader icon="i-lucide-file-diff" :title="t('editor.changes')" :subtitle="subtitle" warning>
    <template #badge>
      <!-- In the file list's colours (EditorFiles.vue). -->
      <UBadge
        v-if="since"
        :label="t(upToDate ? 'editor.statusUpToDate' : 'editor.statusOutdated')"
        :icon="upToDate ? 'i-lucide-check' : 'i-lucide-clock-alert'"
        :color="upToDate ? 'success' : 'warning'"
        variant="subtle"
        size="sm"
      />
    </template>
    <span v-if="changed" class="flex items-center gap-1.5 font-mono text-xs">
      <del class="rounded-sm bg-error/15 px-1 text-error decoration-error/70">{{ t('editor.removed') }}</del>
      <ins class="rounded-sm bg-success/15 px-1 text-success no-underline">{{ t('editor.added') }}</ins>
    </span>
    <UButton icon="i-lucide-eye" :label="t('editor.preview')" :title="t('editor.showPreview')" color="neutral" variant="outline" size="xs" @click="emit('preview')" />
  </EditorPaneHeader>
</template>
