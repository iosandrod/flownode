<script setup lang="ts">
defineProps<{
  content?: {
    fill?: string;
    stroke?: string;
  };
  scale: number;
}>();
</script>

<template>
  <div class="rect-content"
    :style="{ background: content?.fill, border: `1px solid ${content?.stroke}` }">
  </div>
</template>

<style scoped>
.rect-content {
  width: 100%;
  height: 100%;
}
</style>
