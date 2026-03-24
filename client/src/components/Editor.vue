<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { ElMessage } from 'element-plus';
import ComponentPanel from './ComponentPanel.vue';
import Canvas from './Canvas.vue';
import PropertiesPanel from './PropertiesPanel.vue';
import { type Component } from '../types';

const MAX_HISTORY = 100;

const state = reactive({
  templateId: '',
  templateName: 'Untitled',
  canvasWidth: 800,
  canvasHeight: 600,
  components: [] as Component[],
  selectedIds: [] as string[],
  history: [[]] as Component[][],
  historyIndex: 0,
  scale: 1
});

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (state.selectedIds.length > 0) {
      handleDeleteComponents(state.selectedIds);
    }
  } else if (e.key === 'd' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    if (state.selectedIds.length > 0) {
      handleDuplicateComponents(state.selectedIds);
    }
  } else if (e.key === 'g' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    if (state.selectedIds.length >= 2) {
      handleGroup();
    }
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});

const pushHistory = () => {
  const newHistory = state.history.slice(0, state.historyIndex + 1);
  newHistory.push([...state.components]);
  if (newHistory.length > MAX_HISTORY) {
    newHistory.shift();
  }
  state.history = newHistory;
  state.historyIndex = newHistory.length - 1;
};

const templates = ref<any[]>([]);
const showTemplateList = ref(false);

const createNewTemplate = () => {
  state.templateId = `new-${Date.now()}`;
  state.templateName = '新模板';
  state.components = [];
  state.selectedIds = [];
  state.history = [[]];
  state.historyIndex = 0;
};

const loadTemplate = (template: any) => {
  state.templateId = template.id;
  state.templateName = template.name;
  state.components = template.content || [];
  state.selectedIds = [];
  state.history = [template.content || []];
  state.historyIndex = 0;
  showTemplateList.value = false;
};

const handleAddComponent = (component: Component) => {
  console.log('Adding component:', component);
  state.components.push(component);
  pushHistory();
  console.log('Components now:', state.components.length);
};

const handleUpdateComponent = (id: string, updates: Partial<Component>) => {
  const index = state.components.findIndex(c => c.id === id);
  if (index !== -1) {
    state.components[index] = { ...state.components[index], ...updates };
    pushHistory();
  }
};

const handleDeleteComponents = (ids: string[]) => {
  state.components = state.components.filter(c => !ids.includes(c.id));
  state.selectedIds = state.selectedIds.filter(id => !ids.includes(id));
  pushHistory();
};

const handleDuplicateComponents = (ids: string[]) => {
  const newComponents: Component[] = [];
  const idMap: { [key: string]: string } = {};
  
  ids.forEach(id => {
    const comp = state.components.find(c => c.id === id);
    if (comp) {
      const newId = uuidv4();
      idMap[id] = newId;
      newComponents.push({
        ...JSON.parse(JSON.stringify(comp)),
        id: newId,
        x: (comp.x || 0) + 20,
        y: (comp.y || 0) + 20
      });
    }
  });
  
  state.components = [...state.components, ...newComponents];
  state.selectedIds = newComponents.map(c => c.id);
  pushHistory();
};

const handleSelectComponents = (ids: string[]) => {
  state.selectedIds = ids;
};

const handleMoveComponent = (id: string, x: number, y: number) => {
  const index = state.components.findIndex(c => c.id === id);
  if (index !== -1) {
    state.components[index].x = x;
    state.components[index].y = y;
    pushHistory();
  }
};

const handleGroup = () => {
  if (state.selectedIds.length < 2) return;
  const groupId = `group-${Date.now()}`;
  const group: Component = {
    id: groupId,
    type: 'group',
    x: 0,
    y: 0,
    componentIds: [...state.selectedIds],
    children: state.components.filter(c => state.selectedIds.includes(c.id))
  };
  state.components = state.components
    .filter(c => !state.selectedIds.includes(c.id))
    .concat(group);
  state.selectedIds = [groupId];
  pushHistory();
};

const handleUngroup = (id: string) => {
  const group = state.components.find(c => c.id === id && c.type === 'group');
  if (!group || !group.children) return;
  state.components = state.components
    .filter(c => c.id !== id)
    .concat(group.children);
  state.selectedIds = group.children.map(c => c.id);
  pushHistory();
};

const handleUndo = () => {
  if (state.historyIndex <= 0) return;
  state.historyIndex--;
  state.components = [...state.history[state.historyIndex]];
};

const handleRedo = () => {
  if (state.historyIndex >= state.history.length - 1) return;
  state.historyIndex++;
  state.components = [...state.history[state.historyIndex]];
};

const saveTemplate = async () => {
  try {
    if (state.templateId.startsWith('new-')) {
      await axios.post('/api/templates', {
        name: state.templateName,
        width: state.canvasWidth,
        height: state.canvasHeight,
        content: state.components
      });
      ElMessage.success('模板创建成功');
    } else {
      await axios.put(`/api/templates/${state.templateId}`, {
        name: state.templateName,
        width: state.canvasWidth,
        height: state.canvasHeight,
        content: state.components
      });
      ElMessage.success('模板保存成功');
    }
  } catch {
    ElMessage.error('保存失败');
  }
};

createNewTemplate();
</script>

<template>
  <div class="editor">
    <div class="toolbar">
      <el-button @click="showTemplateList = true">模板</el-button>
      <el-button @click="createNewTemplate">新建</el-button>
      <el-button @click="saveTemplate">保存</el-button>
      <el-divider direction="vertical" />
      <el-button @click="handleUndo" :disabled="state.historyIndex <= 0">撤销</el-button>
      <el-button @click="handleRedo" :disabled="state.historyIndex >= state.history.length - 1">重做</el-button>
      <el-divider direction="vertical" />
      <el-button @click="handleGroup" :disabled="state.selectedIds.length < 2">成组</el-button>
      <el-button @click="state.selectedIds[0] && handleUngroup(state.selectedIds[0])" :disabled="state.selectedIds.length !== 1">拆分</el-button>
      <el-divider direction="vertical" />
      <el-button @click="state.scale = 0.5">50%</el-button>
      <el-button @click="state.scale = 1">100%</el-button>
      <el-button @click="state.scale = 1.5">150%</el-button>
    </div>
    
    <div class="main-content">
      <ComponentPanel @add-component="handleAddComponent" />
      <Canvas 
        :components="state.components"
        :selected-ids="state.selectedIds"
        :scale="state.scale"
        :canvas-width="state.canvasWidth"
        :canvas-height="state.canvasHeight"
        @select="handleSelectComponents"
        @add="handleAddComponent"
        @update="handleUpdateComponent"
        @move="handleMoveComponent"
        @group="handleGroup"
        @ungroup="handleUngroup"
        @delete="handleDeleteComponents"
        @duplicate="handleDuplicateComponents"
      />
      <PropertiesPanel 
        :components="state.components"
        :selected-ids="state.selectedIds"
        @update="handleUpdateComponent"
        @delete="handleDeleteComponents"
        @group="handleGroup"
        @ungroup="handleUngroup"
      />
    </div>
    
    <el-dialog v-model="showTemplateList" title="选择模板" width="500px">
      <el-button type="primary" @click="createNewTemplate" style="margin-bottom: 10px">新建模板</el-button>
      <el-table :data="templates" @row-click="loadTemplate">
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="width" label="宽度(mm)" />
        <el-table-column prop="height" label="高度(mm)" />
        <el-table-column prop="updatedAt" label="更新时间">
          <template #default="{ row }">
            {{ new Date(row.updatedAt).toLocaleString() }}
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<style scoped>
.editor {
  display: flex;
  flex-direction: column;
  height: 100vh;
}
.toolbar {
  display: flex;
  align-items: center;
  padding: 8px;
  background: #fff;
  border-bottom: 1px solid #ddd;
}
.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}
</style>
