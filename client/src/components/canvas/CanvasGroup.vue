<script setup lang="ts">
defineProps<{
  content?: {
    children?: any[];
    componentIds?: string[];
  };
  scale: number;
}>();
</script>

<template>
  <div class="group-label">组</div>
</template>

<style scoped>
.group-label {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: rgba(64, 158, 255, 0.2);
  border: 1px dashed #409eff;
}
</style>
