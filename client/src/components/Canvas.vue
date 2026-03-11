<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { v4 as uuidv4 } from 'uuid';
import Moveable from 'moveable';
import { Component } from '../types';

const props = defineProps<{
  components: Component[];
  selectedIds: string[];
  scale: number;
}>();

const emit = defineEmits<{
  (e: 'select', ids: string[]): void;
  (e: 'add', component: Component): void;
  (e: 'update', id: string, updates: Partial<Component>): void;
  (e: 'move', id: string, x: number, y: number): void;
}>();

const canvasRef = ref<HTMLElement | null>(null);
const moveableRef = ref<Moveable | null>(null);
const componentRefs = ref<{ [key: string]: HTMLElement }>({});

const canvasStyle = {
  width: `${800 * props.scale}px`,
  height: `${600 * props.scale}px`
};

const updateMoveable = () => {
  if (!moveableRef.value) return;

  if (props.selectedIds.length === 1) {
    const el = componentRefs.value[props.selectedIds[0]];
    if (el) {
      moveableRef.value.target = el;
    }
  } else {
    moveableRef.value.target = null;
  }
};

watch(() => props.selectedIds, updateMoveable, { immediate: true });
watch(() => props.components.length, () => {
  setTimeout(updateMoveable, 100);
});

onMounted(() => {
  if (!canvasRef.value) return;

  moveableRef.value = new Moveable(canvasRef.value, {
    draggable: true,
    resizable: true,
    rotatable: false,
    origin: false,
    keepRatio: false,
  });

  moveableRef.value.on('drag', ({ target, transform }) => {
    target.style.transform = transform;
  });

  moveableRef.value.on('dragEnd', ({ target }) => {
    if (!target || !props.selectedIds[0]) return;
    const transform = target.style.transform;
    const match = transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
    if (match) {
      const x = parseFloat(match[1]) / props.scale;
      const y = parseFloat(match[2]) / props.scale;
      emit('move', props.selectedIds[0], x, y);
      target.style.transform = `translate(${x * props.scale}px, ${y * props.scale}px)`;
    }
  });

  moveableRef.value.on('resize', ({ target, transform, width, height }) => {
    target.style.width = `${width}px`;
    target.style.height = `${height}px`;
    target.style.transform = transform;
  });

  moveableRef.value.on('resizeEnd', ({ target }) => {
    if (!target || !props.selectedIds[0]) return;
    const transform = target.style.transform;
    let x = 0, y = 0;
    const match = transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
    if (match) {
      x = parseFloat(match[1]) / props.scale;
      y = parseFloat(match[2]) / props.scale;
    }
    const w = parseFloat(target.style.width) / props.scale;
    const h = parseFloat(target.style.height) / props.scale;
    emit('update', props.selectedIds[0], { x, y, width: w, height: h });
    // 用新的x, y设置正确的transform
    target.style.transform = `translate(${x * props.scale}px, ${y * props.scale}px)`;
  });
});

onUnmounted(() => {
  if (moveableRef.value) {
    moveableRef.value.destroy();
  }
});

const setRef = (el: HTMLElement | null, id: string) => {
  if (el) {
    componentRefs.value[id] = el;
  } else {
    delete componentRefs.value[id];
  }
};

const handleDrop = (event: DragEvent) => {
  event.preventDefault();
  const type = event.dataTransfer?.getData('component-type');
  const defaultStr = event.dataTransfer?.getData('component-default');
  if (!type || !defaultStr) return;

  const rect = canvasRef.value?.getBoundingClientRect();
  if (!rect) return;

  const x = (event.clientX - rect.left) / props.scale;
  const y = (event.clientY - rect.top) / props.scale;
  const defaults = JSON.parse(defaultStr);

  const component: Component = {
    id: uuidv4(),
    type: type as any,
    x,
    y,
    width: defaults.width || 100,
    height: defaults.height || 30,
    content: defaults
  };

  emit('add', component);
};

const handleDragOver = (event: DragEvent) => {
  event.preventDefault();
};

const handleCanvasClick = (event: MouseEvent) => {
  if ((event.target as HTMLElement).classList.contains('canvas')) {
    emit('select', []);
  }
};

const handleComponentClick = (id: string, event: MouseEvent) => {
  event.stopPropagation();
  if (event.ctrlKey || event.metaKey) {
    const newIds = props.selectedIds.includes(id)
      ? props.selectedIds.filter(i => i !== id)
      : [...props.selectedIds, id];
    emit('select', newIds);
  } else {
    emit('select', [id]);
  }
};

const getComponentStyle = (comp: Component) => ({
  position: 'absolute' as const,
  left: '0',
  top: '0',
  width: `${(comp.width || 100) * props.scale}px`,
  height: `${(comp.height || 30) * props.scale}px`,
  transform: `translate(${comp.x * props.scale}px, ${comp.y * props.scale}px)`
});
</script>

<template>
  <div class="canvas-wrapper">
    <div style="padding: 5px; background: #eee; font-size: 12px;">
      Components: {{ components.length }} | Selected: {{ selectedIds }}
    </div>
    <div ref="canvasRef" class="canvas" :style="canvasStyle" @drop="handleDrop" @dragover="handleDragOver"
      @click="handleCanvasClick">
      <div v-for="comp in components" :key="comp.id" :ref="(el) => setRef(el as HTMLElement, comp.id)"
        :class="['component-wrapper', { selected: selectedIds.includes(comp.id) }]" :style="getComponentStyle(comp)"
        @click="handleComponentClick(comp.id, $event)">
        <template v-if="comp.type === 'text'">
          <div class="text-content"
            :style="{ fontSize: (comp.content?.fontSize || 16) * scale + 'px', color: comp.content?.color }">
            {{ comp.content?.content || '文本' }}
          </div>
        </template>
        <template v-else-if="comp.type === 'rect'">
          <div class="rect-content"
            :style="{ background: comp.content?.fill, border: `1px solid ${comp.content?.stroke}` }"></div>
        </template>
        <template v-else-if="comp.type === 'line'">
          <svg class="line-content" :width="(comp.content?.x2 - comp.content?.x1 || 100) * scale"
            :height="(comp.content?.strokeWidth || 2) * scale">
            <line :x1="0" :y1="0" :x2="(comp.content?.x2 - comp.content?.x1 || 100) * scale"
              :y2="(comp.content?.y2 - comp.content?.y1 || 0) * scale" :stroke="comp.content?.stroke || '#000'"
              :stroke-width="(comp.content?.strokeWidth || 2) * scale" />
          </svg>
        </template>
        <template v-else-if="comp.type === 'image'">
          <img v-if="comp.content?.src" :src="comp.content.src"
            style="width: 100%; height: 100%; object-fit: contain" />
          <div v-else class="placeholder">图片</div>
        </template>
        <template v-else-if="comp.type === 'barcode'">
          <div class="barcode-placeholder">{{ comp.content?.content || '条形码' }}</div>
        </template>
        <template v-else-if="comp.type === 'qrcode'">
          <div class="qrcode-placeholder">二维码</div>
        </template>
        <template v-else-if="comp.type === 'table'">
          <table class="table-content" :border="comp.content?.border ? 1 : 0">
            <tr v-for="i in (comp.content?.rows || 3)" :key="i">
              <td v-for="j in (comp.content?.cols || 3)" :key="j">Cell</td>
            </tr>
          </table>
        </template>
        <template v-else-if="comp.type === 'group'">
          <div class="group-label">组</div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.canvas-wrapper {
  flex: 1;
  overflow: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
  background: #f0f0f0;
}

.canvas {
  position: relative;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.component-wrapper {
  border: 1px solid transparent;
  cursor: move;
  user-select: none;
  box-sizing: border-box;
}

.component-wrapper.selected {
  border: 2px solid #409eff;
  z-index: 10;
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
