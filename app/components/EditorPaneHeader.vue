<!-- What an editor pane shows (EditorFile.vue), above it rather than in it: the
     two panes' text starts at the same height then, for a line and the one it
     goes with to be side by side. Its top, as GitHub's editor has it: the pane's
     frame goes on around it, and the pane's top edge is the line between them.
     The badge slot follows the title, the default slot goes at the end. -->
<script setup lang="ts">
defineProps<{ icon: string, title: string, subtitle?: string, warning?: boolean }>()
</script>

<template>
  <div
    :class="[
      'flex flex-wrap items-center gap-x-3 gap-y-1 rounded-t-md border-b-0 px-3 py-1.5',
      warning ? 'border-2 border-warning/50 bg-warning/10' : 'border border-accented bg-elevated',
    ]"
  >
    <UIcon :name="icon" :class="['size-4 shrink-0', warning ? 'text-warning' : 'text-muted']" />
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-x-2">
        <h2 class="text-sm font-semibold text-highlighted">
          {{ title }}
        </h2>
        <slot name="badge" />
      </div>
      <p v-if="subtitle" class="text-xs text-muted">
        {{ subtitle }}
      </p>
    </div>
    <slot />
  </div>
</template>
