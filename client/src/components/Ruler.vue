<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  length: number;
  scale: number;
  direction: 'horizontal' | 'vertical';
}>();

const TICK_INTERVAL_SMALL = 10;
const TICK_INTERVAL_MEDIUM = 50;
const TICK_INTERVAL_LARGE = 100;

const ticks = computed(() => {
  const result: { position: number; isMedium: boolean; isLarge: boolean; label?: number }[] = [];
  const scaledLength = props.length / props.scale;
  
  for (let i = 0; i <= scaledLength; i += TICK_INTERVAL_SMALL) {
    const isMedium = i % TICK_INTERVAL_MEDIUM === 0;
    const isLarge = i % TICK_INTERVAL_LARGE === 0;
    result.push({
      position: i * props.scale,
      isMedium,
      isLarge,
      label: isLarge ? i : undefined
    });
  }
  
  return result;
});
</script>

<template>
  <div :class="['ruler', direction]">
    <div 
      v-for="(tick, index) in ticks" 
      :key="index"
      :class="['tick', { medium: tick.isMedium, large: tick.isLarge }]"
      :style="{ [direction === 'horizontal' ? 'left' : 'top']: tick.position + 'px' }"
    >
      <span v-if="tick.label" class="label">{{ tick.label }}</span>
    </div>
  </div>
</template>

<style scoped>
.ruler {
  position: relative;
  background: #f5f5f5;
  border: 1px solid #ccc;
  box-sizing: border-box;
}

.ruler.horizontal {
  height: 24px;
  width: 100%;
  border-bottom: 1px solid #999;
}

.ruler.vertical {
  width: 24px;
  height: 100%;
  border-right: 1px solid #999;
}

.tick {
  position: absolute;
  background: #666;
}

.ruler.horizontal .tick {
  width: 1px;
  height: 4px;
}

.ruler.horizontal .tick.medium {
  height: 8px;
}

.ruler.horizontal .tick.large {
  height: 12px;
}

.ruler.vertical .tick {
  height: 1px;
  width: 4px;
}

.ruler.vertical .tick.medium {
  width: 8px;
}

.ruler.vertical .tick.large {
  width: 12px;
}

.label {
  position: absolute;
  font-size: 10px;
  color: #666;
  white-space: nowrap;
}

.ruler.horizontal .label {
  top: 14px;
  left: 2px;
}

.ruler.vertical .label {
  left: 14px;
  top: 2px;
  writing-mode: vertical-rl;
  text-orientation: mixed;
}
</style>
