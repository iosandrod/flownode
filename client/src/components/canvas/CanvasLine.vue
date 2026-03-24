<script setup lang="ts">
defineProps<{
  content?: {
    x1?: number;
    y1?: number;
    x2?: number;
    y2?: number;
    stroke?: string;
    strokeWidth?: number;
  };
  scale: number;
}>();
</script>

<template>
  <svg class="line-content" :width="(content?.x2 - content?.x1 || 100) * scale"
    :height="(content?.strokeWidth || 2) * scale">
    <line :x1="0" :y1="0" :x2="(content?.x2 - content?.x1 || 100) * scale"
      :y2="(content?.y2 - content?.y1 || 0) * scale" :stroke="content?.stroke || '#000'"
      :stroke-width="(content?.strokeWidth || 2) * scale" />
  </svg>
</template>

<style scoped>
.line-content {
  overflow: visible;
}
</style>
