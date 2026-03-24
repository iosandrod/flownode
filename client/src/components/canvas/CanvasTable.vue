<script setup lang="ts">
defineProps<{
  content?: {
    rows?: number;
    cols?: number;
    border?: boolean;
  };
  scale: number;
}>();
</script>

<template>
  <table class="table-content" :border="content?.border ? 1 : 0">
    <tr v-for="i in (content?.rows || 3)" :key="i">
      <td v-for="j in (content?.cols || 3)" :key="j">Cell</td>
    </tr>
  </table>
</template>

<style scoped>
.table-content {
  width: 100%;
  height: 100%;
  border-collapse: collapse;
}

.table-content td {
  border: 1px solid #000;
  padding: 4px;
  text-align: center;
  font-size: 12px;
}
</style>
