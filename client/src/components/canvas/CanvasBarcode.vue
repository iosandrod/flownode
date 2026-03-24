<script setup lang="ts">
defineProps<{
  content?: {
    content?: string;
  };
  scale: number;
}>();
</script>

<template>
  <div class="barcode-placeholder">{{ content?.content || '条形码' }}</div>
</template>

<style scoped>
.barcode-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: #f5f5f5;
  border: 1px dashed #999;
}
</style>
