<script setup lang="ts">
import { ref } from 'vue';
import { v4 as uuidv4 } from 'uuid';
import { type Component } from '../types';

const emit = defineEmits<{ (e: 'add-component', component: Component): void }>();

const components = [
  { type: 'text', label: '文本', icon: 'T', default: { content: '文本', fontSize: 16, color: '#000000' } },
  { type: 'rect', label: '矩形', icon: '□', default: { width: 100, height: 50, fill: '#ffffff', stroke: '#000000' } },
  { type: 'line', label: '线条', icon: '—', default: { x1: 0, y1: 0, x2: 100, y2: 0, stroke: '#000000', strokeWidth: 2 } },
  { type: 'image', label: '图片', icon: '🖼', default: { src: '', width: 100, height: 100 } },
  { type: 'barcode', label: '条形码', icon: '|||', default: { content: '12345678', width: 100, height: 30 } },
  { type: 'qrcode', label: '二维码', icon: '▦', default: { content: 'https://example.com', width: 80, height: 80 } },
  { type: 'table', label: '表格', icon: '⊞', default: { rows: 3, cols: 3, data: [], border: true } }
];

const onDragStart = (event: DragEvent, comp: any) => {
  event.dataTransfer?.setData('component-type', comp.type);
  event.dataTransfer?.setData('component-default', JSON.stringify(comp.default));
};
</script>

<template>
  <div class="component-panel">
    <h3>组件</h3>
    <div class="component-list">
      <div
        v-for="comp in components"
        :key="comp.type"
        class="component-item"
        draggable="true"
        @dragstart="onDragStart($event, comp)"
      >
        <span class="icon">{{ comp.icon }}</span>
        <span>{{ comp.label }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.component-panel {
  width: 200px;
  padding: 10px;
  border-right: 1px solid #ddd;
  background: #fff;
}
h3 {
  margin-bottom: 10px;
  font-size: 14px;
}
.component-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.component-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: grab;
  transition: all 0.2s;
}
.component-item:hover {
  border-color: #409eff;
  background: #f5f7fa;
}
.icon {
  font-size: 16px;
  width: 24px;
  text-align: center;
}
</style>
