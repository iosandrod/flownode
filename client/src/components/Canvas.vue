<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, computed, type DefineComponent } from 'vue';
import { v4 as uuidv4 } from 'uuid';
import Moveable from 'moveable';
import Selecto from 'selecto';
import { type Component } from '../types';
import Ruler from './Ruler.vue';
import * as CanvasComponents from './canvas';

const componentMap = {
  text: CanvasComponents.CanvasText,
  rect: CanvasComponents.CanvasRect,
  line: CanvasComponents.CanvasLine,
  image: CanvasComponents.CanvasImage,
  barcode: CanvasComponents.CanvasBarcode,
  qrcode: CanvasComponents.CanvasQrcode,
  table: CanvasComponents.CanvasTable,
  group: CanvasComponents.CanvasGroup,
};

const props = defineProps<{
  components: Component[];
  selectedIds: string[];
  scale: number;
  canvasWidth: number;
  canvasHeight: number;
}>();

const emit = defineEmits<{
  (e: 'select', ids: string[]): void;
  (e: 'add', component: Component): void;
  (e: 'update', id: string, updates: Partial<Component>): void;
  (e: 'move', id: string, x: number, y: number): void;
  (e: 'group'): void;
  (e: 'ungroup', id: string): void;
  (e: 'delete', ids: string[]): void;
  (e: 'duplicate', ids: string[]): void;
}>();

const emitSelect = (ids: any) => emit('select', ids);
const emitAdd = (component: Component) => emit('add', component);
const emitUpdate = (id: string, updates: Partial<Component>) => emit('update', id, updates);
const emitMove = (id: string, x: number, y: number) => emit('move', id, x, y);
const emitGroup = () => emit('group');
const emitUngroup = (id: string) => emit('ungroup', id);
const emitDelete = (ids: string[]) => emit('delete', ids);
const emitDuplicate = (ids: string[]) => emit('duplicate', ids);

const canvasRef = ref<HTMLElement | null>(null);
const moveableRef = ref<Moveable>(null as any);
const selectoRef = ref<Selecto>(null as any);//
const componentRefs = ref<{ [key: string]: HTMLElement }>({});
const scrollLeft = ref(0);
const scrollTop = ref(0);
const contextMenuVisible = ref(false);
const contextMenuPosition = ref({ x: 0, y: 0 });
const contextMenuTargetId = ref<string | null>(null);

const canvasStyle = computed(() => ({
  width: `${props.canvasWidth * props.scale}px`,
  height: `${props.canvasHeight * props.scale}px`
}));

const updateMoveable = () => {
  if (!moveableRef.value || !canvasRef.value) {
    console.log('Missing refs:', { moveable: !!moveableRef.value, canvas: !!canvasRef.value });
    return;
  }

  if (props.selectedIds.length >= 1) {
    const targets = props.selectedIds
      .map(id => componentRefs.value[id])
      .filter(Boolean);

    if (targets.length > 0) {
      if (targets.length === 1) {
        moveableRef.value.setState({ target: targets[0] } as any);
      } else {
        moveableRef.value.setState({ target: targets[0] } as any);
      }
      moveableRef.value.updateRect();

      const controlBox = moveableRef.value.getControlBoxElement();
      if (controlBox) {
        (controlBox as HTMLElement).style.display = 'block';
      }
    }
  } else {
    moveableRef.value.setState({ target: null } as any);
    const controlBox = moveableRef.value.getControlBoxElement();
    if (controlBox) {
      (controlBox as HTMLElement).style.display = 'none';
    }
  }
};

watch(() => props.selectedIds, () => {
  if (props.selectedIds.length > 0) {
    setTimeout(updateMoveable, 100);
  } else {
    updateMoveable();
  }
}, { immediate: true });

watch(() => props.components.length, () => {
  setTimeout(updateMoveable, 150);
});

onMounted(() => {
  if (!canvasRef.value) return;

  moveableRef.value = new Moveable(canvasRef.value, {
    draggable: true,
    resizable: true,
    rotatable: false,
    origin: false,
    keepRatio: false,
    renderDirections: ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'],
  });

  selectoRef.value = new Selecto({
    container: canvasRef.value,
    rootContainer: canvasRef.value,
    selectableTargets: ['.component-wrapper'],
    hitRate: 100,
    selectFromInside: true,
    selectByClick: true,
    preventDragFromInside: false,
    toggleContinueSelect: 'shift',
    ratio: 0,
  });

  selectoRef.value?.on('selectStart', (e) => {
    e.stop();
  });

  selectoRef.value?.on('select', (e) => {
    const ids = e.selected
      .filter((el): el is HTMLElement => el instanceof HTMLElement)
      .map(el => el.dataset.id)
      .filter(Boolean);
    emitSelect(ids);
  });

  selectoRef.value?.on('selectEnd', (e) => {
    if (e.selected.length > 0) {
      const ids = e.selected
        .filter((el): el is HTMLElement => el instanceof HTMLElement)
        .map(el => el.dataset.id)
        .filter(Boolean);
      emitSelect(ids);

      if (e.isDragStart && moveableRef.value) {
        moveableRef.value.waitToChangeTarget().then(() => {
          moveableRef.value?.setState({ target: e.selected[0] as HTMLElement } as any);
        });
      }
    }
  });

  moveableRef.value?.on('drag', ({ target, transform }) => {
    target.style.transform = transform;
  });

  moveableRef.value?.on('dragEnd', ({ target }) => {
    if (!target) return;
    const targetId = target.dataset.id;
    if (!targetId) return;

    const transform = target.style.transform;
    const match = transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
    if (match) {
      const x = parseFloat(match[1]) / props.scale;
      const y = parseFloat(match[2]) / props.scale;
      emitMove(targetId, x, y);
      target.style.transform = `translate(${x * props.scale}px, ${y * props.scale}px)`;
    }
  });

  moveableRef.value?.on('dragGroup', ({ targets, transform }) => {
    targets.forEach((target) => {
      if (target instanceof HTMLElement) {
        target.style.transform = transform;
      }
    });
  });

  moveableRef.value?.on('dragGroupEnd', ({ targets }) => {
    targets.forEach((target) => {
      if (!(target instanceof HTMLElement)) return;
      const targetId = target.dataset.id;
      if (!targetId) return;
      const transform = target.style.transform;
      const match = transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
      if (match) {
        const x = parseFloat(match[1]) / props.scale;
        const y = parseFloat(match[2]) / props.scale;
        emitMove(targetId, x, y);
        target.style.transform = `translate(${x * props.scale}px, ${y * props.scale}px)`;
      }
    });
  });

  moveableRef.value?.on('resize', ({ target, transform, width, height }) => {
    target.style.width = `${width}px`;
    target.style.height = `${height}px`;
    target.style.transform = transform;
  });

  moveableRef.value?.on('resizeEnd', ({ target }) => {
    if (!target) return;
    const targetId = target.dataset.id;
    if (!targetId) return;

    const transform = target.style.transform;
    let x = 0, y = 0;
    const match = transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
    if (match) {
      x = parseFloat(match[1]) / props.scale;
      y = parseFloat(match[2]) / props.scale;
    }
    const w = parseFloat(target.style.width) / props.scale;
    const h = parseFloat(target.style.height) / props.scale;
    emitUpdate(targetId, { x, y, width: w, height: h });
    target.style.transform = `translate(${x * props.scale}px, ${y * props.scale}px)`;
  });

  moveableRef.value?.on('resizeGroup', ({ targets, transform, width, height }) => {
    targets.forEach((target) => {
      if (target instanceof HTMLElement) {
        target.style.width = `${width}px`;
        target.style.height = `${height}px`;
        target.style.transform = transform;
      }
    });
  });

  moveableRef.value?.on('resizeGroupEnd', ({ targets }) => {
    targets.forEach((target) => {
      if (!(target instanceof HTMLElement)) return;
      const targetId = target.dataset.id;
      if (!targetId) return;
      const transform = target.style.transform;
      let x = 0, y = 0;
      const match = transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
      if (match) {
        x = parseFloat(match[1]) / props.scale;
        y = parseFloat(match[2]) / props.scale;
      }
      const w = parseFloat(target.style.width) / props.scale;
      const h = parseFloat(target.style.height) / props.scale;
      emitUpdate(targetId, { x, y, width: w, height: h });
      target.style.transform = `translate(${x * props.scale}px, ${y * props.scale}px)`;
    });
  });
});

onUnmounted(() => {
  if (moveableRef.value) {
    moveableRef.value.destroy();
  }
  if (selectoRef.value) {
    selectoRef.value.destroy();
  }
});

const setRef = (el: HTMLElement | null, id: string) => {
  if (el) {
    el.dataset.id = id;
    componentRefs.value[id] = el;
  } else {
    delete componentRefs.value[id];
  }
};

const handleDrop = (event: DragEvent) => {
  event.preventDefault();
  const type = event.dataTransfer?.getData('component-type') as Component['type'];
  const defaultStr = event.dataTransfer?.getData('component-default');
  if (!type || !defaultStr) return;

  const rect = canvasRef.value?.getBoundingClientRect();
  if (!rect) return;

  const x = (event.clientX - rect.left) / props.scale;
  const y = (event.clientY - rect.top) / props.scale;
  const defaults = JSON.parse(defaultStr);

  const component: Component = {
    id: uuidv4(),
    type,
    x,
    y,
    width: defaults.width || 100,
    height: defaults.height || 30,
    content: defaults
  };

  emitAdd(component);
};

const handleDragOver = (event: DragEvent) => {
  event.preventDefault();
};

const handleScroll = (event: Event) => {
  const target = event.target as HTMLElement;
  scrollLeft.value = target.scrollLeft;
  scrollTop.value = target.scrollTop;
};

const handleCanvasClick = (event: MouseEvent) => {
  if ((event.target as HTMLElement).classList.contains('canvas')) {
    emitSelect([]);
  }
  contextMenuVisible.value = false;
};

const handleComponentClick = (id: string, event: MouseEvent) => {
  event.stopPropagation();
  if (event.ctrlKey || event.metaKey) {
    const newIds = props.selectedIds.includes(id)
      ? props.selectedIds.filter(i => i !== id)
      : [...props.selectedIds, id];
    emitSelect(newIds);
  } else {
    emitSelect([id]);
  }
  contextMenuVisible.value = false;
};

const handleContextMenu = (id: string | null, event: MouseEvent) => {
  event.preventDefault();
  event.stopPropagation();

  if (id && !props.selectedIds.includes(id)) {
    emitSelect([id]);
  }

  contextMenuTargetId.value = id;
  contextMenuPosition.value = { x: event.clientX, y: event.clientY };
  contextMenuVisible.value = true;
};

const handleCanvasContextMenu = (event: MouseEvent) => {
  handleContextMenu(null, event);
};

const handleComponentContextMenu = (id: string, event: MouseEvent) => {
  handleContextMenu(id, event);
};

const closeContextMenu = () => {
  contextMenuVisible.value = false;
};

const getComponentStyle = (comp: Component) => ({
  position: 'absolute' as const,
  width: `${(comp.width || 100) * props.scale}px`,
  height: `${(comp.height || 30) * props.scale}px`,
  transform: `translate(${comp.x * props.scale}px, ${comp.y * props.scale}px)`
});

const handleGroup = () => {
  emitGroup();
};

const handleUngroup = () => {
  if (contextMenuTargetId.value) {
    emitUngroup(contextMenuTargetId.value);
  }
};

const handleDelete = () => {
  const ids = props.selectedIds.length > 0 ? props.selectedIds : (contextMenuTargetId.value ? [contextMenuTargetId.value] : []);
  if (ids.length > 0) {
    emitDelete(ids);
  }
  closeContextMenu();
};

const handleDuplicate = () => {
  const ids = props.selectedIds.length > 0 ? props.selectedIds : (contextMenuTargetId.value ? [contextMenuTargetId.value] : []);
  if (ids.length > 0) {
    emitDuplicate(ids);
  }
  closeContextMenu();
};

document.addEventListener('click', closeContextMenu);
</script>

<template>
  <div class="canvas-wrapper">
    <div style="padding: 5px; background: #eee; font-size: 12px;">
      Components: {{ components.length }} | Selected: {{ selectedIds }}
    </div>
    <div class="canvas-container">
      <div class="corner"></div>
      <Ruler class="ruler-top" :length="canvasWidth * scale" :scale="scale" direction="horizontal" />
      <div class="ruler-left-wrapper">
        <Ruler class="ruler-left" :length="canvasHeight * scale" :scale="scale" direction="vertical" />
      </div>
      <div ref="canvasRef" class="canvas" :style="canvasStyle" @drop="handleDrop" @dragover="handleDragOver"
        @click="handleCanvasClick" @scroll="handleScroll" @contextmenu="handleCanvasContextMenu">
        <div v-for="comp in components" :key="comp.id" :ref="(el) => setRef(el as HTMLElement, comp.id)"
          :class="['component-wrapper', { selected: selectedIds.includes(comp.id) }]" :style="getComponentStyle(comp)"
          :data-id="comp.id" @click="handleComponentClick(comp.id, $event)"
          @contextmenu="handleComponentContextMenu(comp.id, $event)">
          <component :is="componentMap[comp.type]" :content="comp.content" :scale="scale" />
        </div>
      </div>

      <!-- Context Menu -->
      <div v-if="contextMenuVisible" class="context-menu"
        :style="{ left: contextMenuPosition.x + 'px', top: contextMenuPosition.y + 'px' }" @click.stop>
        <div class="context-menu-item" @click="handleDuplicate">复制</div>
        <div class="context-menu-item" @click="handleGroup" v-if="selectedIds.length >= 2">成组</div>
        <div class="context-menu-item" @click="handleUngroup"
          v-if="selectedIds.length === 1 && components.find(c => c.id === selectedIds[0])?.type === 'group'">拆分</div>
        <div class="context-menu-item danger" @click="handleDelete">删除</div>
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

.canvas-container {
  position: relative;
  display: grid;
  grid-template-columns: 24px 1fr;
  grid-template-rows: 24px 1fr;
  gap: 0;
}

.corner {
  grid-column: 1;
  grid-row: 1;
  background: #e0e0e0;
  border-right: 1px solid #ccc;
  border-bottom: 1px solid #ccc;
}

.ruler-top {
  grid-column: 2;
  grid-row: 1;
}

.ruler-left-wrapper {
  grid-column: 1;
  grid-row: 2;
  overflow: hidden;
}

.ruler-left {
  height: 100%;
}

.canvas {
  position: relative;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  grid-column: 2;
  grid-row: 2;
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

.context-menu {
  position: fixed;
  background: #fff;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  min-width: 100px;
}

.context-menu-item {
  padding: 8px 16px;
  cursor: pointer;
  font-size: 14px;
}

.context-menu-item:hover {
  background: #f5f5f5;
}

.context-menu-item.danger {
  color: #f56c6c;
}

.context-menu-item.danger:hover {
  background: #fef0f0;
}



:deep(.moveable-line) {
  border-color: blue !important;
  z-index: 9998 !important;
}

:deep(.moveable-area) {
  background: rgba(64, 158, 255, 0.1) !important;
  z-index: 9997 !important;
}
</style>
