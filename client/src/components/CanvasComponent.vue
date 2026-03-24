<script setup lang="ts">
import { type Component } from '../types';

const props = defineProps<{
  component: Component;
  selected: boolean;
  scale: number;
}>();

const emit = defineEmits<{
  (e: 'select'): void;
  (e: 'update', updates: Partial<Component>): void;
  (e: 'move', x: number, y: number): void;
}>();

const style = {
  left: `${props.component.x * props.scale}px`,
  top: `${props.component.y * props.scale}px`,
  width: `${(props.component.width || 100) * props.scale}px`,
  height: `${(props.component.height || 30) * props.scale}px`,
  transform: `rotate(${props.component.rotation || 0}deg)`
};

const isGroup = props.component.type === 'group';
</script>

<template>
  <div class="canvas-component" :class="{ selected, group: isGroup }" :style="style" @click.stop="emit('select')">
    <template v-if="component.type === 'text'">
      <div class="text-content"
        :style="{ fontSize: (component.content?.fontSize || 16) * scale + 'px', color: component.content?.color }">
        {{ component.content?.content || '文本' }}
      </div>
    </template>
    <template v-else-if="component.type === 'rect'">
      <div class="rect-content"
        :style="{ background: component.content?.fill, border: `1px solid ${component.content?.stroke}` }"></div>
    </template>
    <template v-else-if="component.type === 'line'">
      <svg class="line-content" :width="(component.content?.x2 - component.content?.x1) * scale"
        :height="component.content?.strokeWidth * scale">
        <line :x1="0" :y1="0" :x2="(component.content?.x2 - component.content?.x1) * scale"
          :y2="(component.content?.y2 - component.content?.y1) * scale" :stroke="component.content?.stroke"
          :stroke-width="component.content?.strokeWidth * scale" />
      </svg>
    </template>
    <template v-else-if="component.type === 'image'">
      <img v-if="component.content?.src" :src="component.content.src"
        style="width: 100%; height: 100%; object-fit: contain" />
      <div v-else class="placeholder">图片</div>
    </template>
    <template v-else-if="component.type === 'barcode'">
      <div class="barcode-placeholder">{{ component.content?.content || '条形码' }}</div>
    </template>
    <template v-else-if="component.type === 'qrcode'">
      <div class="qrcode-placeholder">二维码</div>
    </template>
    <template v-else-if="component.type === 'table'">
      <table class="table-content" :border="component.content?.border ? 1 : 0">
        <tr v-for="i in (component.content?.rows || 3)" :key="i">
          <td v-for="j in (component.content?.cols || 3)" :key="j">Cell</td>
        </tr>
      </table>
    </template>
    <template v-else-if="component.type === 'group'">
      <div class="group-label">组</div>
    </template>
  </div>
</template>

<style scoped>
.canvas-component {
  position: absolute;
  border: 1px solid transparent;
  cursor: move;
  user-select: none;
}

.canvas-component.selected {
  border: 2px solid #409eff;
}

.canvas-component.group {
  background: rgba(64, 158, 255, 0.1);
}

.text-content {
  white-space: nowrap;
  overflow: hidden;
}

.rect-content {
  width: 100%;
  height: 100%;
}

.line-content {
  overflow: visible;
}

.placeholder,
.barcode-placeholder,
.qrcode-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: #f5f5f5;
  border: 1px dashed #999;
}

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

.group-label {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: rgba(64, 158, 255, 0.2);
  border: 1px dashed #409eff;
}
</style>
