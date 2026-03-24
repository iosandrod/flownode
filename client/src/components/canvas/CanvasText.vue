<script setup lang="ts">
defineProps<{
  content?: {
    content?: string;
    fontSize?: number;
    color?: string;
  };
  scale: number;
}>();
</script>

<template>
  <div class="text-content"
    :style="{ fontSize: (content?.fontSize || 16) * scale + 'px', color: content?.color }">
    {{ content?.content || '文本' }}
  </div>
</template>

<style scoped>
.text-content {
  white-space: nowrap;
  overflow: hidden;
}
</style>
