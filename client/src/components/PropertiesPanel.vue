<script setup lang="ts">
import { computed } from 'vue';
import { type Component } from '../types';

const props = defineProps<{
  components: Component[];
  selectedIds: string[];
}>();

const emit = defineEmits<{
  (e: 'update', id: string, updates: Partial<Component>): void;
  (e: 'delete', ids: string[]): void;
  (e: 'group'): void;
  (e: 'ungroup', id: string): void;
}>();

const selectedComponents = computed(() => 
  props.components.filter(c => props.selectedIds.includes(c.id))
);

const selectedComponent = computed(() => selectedComponents.value[0]);

const updateContent = (key: string, value: any) => {
  if (!selectedComponent.value) return;
  const content = { ...selectedComponent.value.content, [key]: value };
  emit('update', selectedComponent.value.id, { content });
};

const updatePosition = (key: 'x' | 'y' | 'width' | 'height', value: number) => {
  if (!selectedComponent.value) return;
  emit('update', selectedComponent.value.id, { [key]: value });
};
</script>

<template>
  <div class="properties-panel">
    <h3>属性</h3>
    
    <div v-if="selectedIds.length === 0" class="empty-state">
      未选中组件
    </div>
    
    <div v-else-if="selectedIds.length > 1" class="multi-select">
      <p>已选中 {{ selectedIds.length }} 个组件</p>
      <el-button type="primary" @click="emit('group')">成组</el-button>
      <el-button type="danger" @click="emit('delete', selectedIds)">删除</el-button>
    </div>
    
    <div v-else-if="selectedComponent" class="properties-form">
      <div class="property-group">
        <label>类型</label>
        <span>{{ selectedComponent.type }}</span>
      </div>
      
      <div class="property-group">
        <label>位置</label>
        <div class="input-row">
          <el-input-number 
            :modelValue="selectedComponent.x" 
            @update:modelValue="v => updatePosition('x', v)"
            :min="0" :step="1" size="small"
          />
          <el-input-number 
            :modelValue="selectedComponent.y" 
            @update:modelValue="v => updatePosition('y', v)"
            :min="0" :step="1" size="small"
          />
        </div>
      </div>
      
      <div class="property-group">
        <label>尺寸</label>
        <div class="input-row">
          <el-input-number 
            :modelValue="selectedComponent.width" 
            @update:modelValue="v => updatePosition('width', v)"
            :min="1" :step="1" size="small"
          />
          <el-input-number 
            :modelValue="selectedComponent.height" 
            @update:modelValue="v => updatePosition('height', v)"
            :min="1" :step="1" size="small"
          />
        </div>
      </div>
      
      <template v-if="selectedComponent.type === 'text'">
        <div class="property-group">
          <label>文本内容</label>
          <el-input 
            :modelValue="selectedComponent.content?.content" 
            @update:modelValue="v => updateContent('content', v)"
          />
        </div>
        <div class="property-group">
          <label>字体大小</label>
          <el-input-number 
            :modelValue="selectedComponent.content?.fontSize" 
            @update:modelValue="v => updateContent('fontSize', v)"
            :min="8" :max="72" :step="1" size="small"
          />
        </div>
        <div class="property-group">
          <label>颜色</label>
          <el-color-picker 
            :modelValue="selectedComponent.content?.color" 
            @update:modelValue="v => updateContent('color', v)"
          />
        </div>
      </template>
      
      <div class="property-group">
        <el-button type="danger" @click="emit('delete', [selectedComponent.id])">删除</el-button>
        <el-button v-if="selectedComponent.type === 'group'" @click="emit('ungroup', selectedComponent.id)">拆分</el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.properties-panel {
  width: 250px;
  padding: 10px;
  border-left: 1px solid #ddd;
  background: #fff;
  overflow-y: auto;
}
h3 {
  margin-bottom: 10px;
  font-size: 14px;
}
.empty-state {
  color: #999;
  text-align: center;
  padding: 20px;
}
.multi-select, .properties-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.property-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.property-group label {
  font-size: 12px;
  color: #666;
}
.input-row {
  display: flex;
  gap: 8px;
}
.input-row .el-input-number {
  flex: 1;
}
</style>
