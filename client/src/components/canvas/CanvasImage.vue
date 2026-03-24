<script setup lang="ts">
defineProps<{
  content?: {
    src?: string;
  };
  scale: number;
}>();
</script>

<template>
  <img v-if="content?.src" :src="content.src" style="width: 100%; height: 100%; object-fit: contain" />
  <div v-else class="placeholder">图片</div>
</template>

<style scoped>
.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: #f5f5f5;
  border: 1px dashed #999;
}
</style>
