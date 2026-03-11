import { createMachine, assign } from 'xstate';
import { Component } from '../types';

interface EditorContext {
  templateId: string;
  templateName: string;
  canvasWidth: number;
  canvasHeight: number;
  components: Component[];
  selectedIds: string[];
  history: Component[][];
  historyIndex: number;
  scale: number;
}

export const editorMachine = createMachine({
  id: 'editor',
  initial: 'editing',
  context: {
    templateId: '',
    templateName: 'Untitled',
    canvasWidth: 800,
    canvasHeight: 600,
    components: [],
    selectedIds: [],
    history: [[]],
    historyIndex: 0,
    scale: 1
  },
  states: {
    editing: {
      on: {
        SET_TEMPLATE: {
          actions: assign((context, event: any) => {
            if (!event || !event.templateId) return context;
            return {
              ...context,
              templateId: event.templateId,
              templateName: event.name,
              canvasWidth: event.width,
              canvasHeight: event.height,
              components: event.content,
              history: [event.content],
              historyIndex: 0
            };
          })
        },
        ADD_COMPONENT: {
          actions: assign((context, event: any) => {
            if (!event || !event.component) return context;
            const newComponents = [...context.components, event.component];
            return {
              ...context,
              components: newComponents,
              history: [...context.history.slice(0, context.historyIndex + 1), newComponents],
              historyIndex: context.historyIndex + 1
            };
          })
        },
        UPDATE_COMPONENT: {
          actions: assign((context, event: any) => {
            if (!event || !event.id) return context;
            const newComponents = context.components.map(c => 
              c.id === event.id ? { ...c, ...event.updates } : c
            );
            return {
              ...context,
              components: newComponents,
              history: [...context.history.slice(0, context.historyIndex + 1), newComponents],
              historyIndex: context.historyIndex + 1
            };
          })
        },
        DELETE_COMPONENTS: {
          actions: assign((context, event: any) => {
            if (!event || !event.ids) return context;
            const newComponents = context.components.filter(c => !event.ids.includes(c.id));
            return {
              ...context,
              components: newComponents,
              selectedIds: context.selectedIds.filter(id => !event.ids.includes(id)),
              history: [...context.history.slice(0, context.historyIndex + 1), newComponents],
              historyIndex: context.historyIndex + 1
            };
          })
        },
        SELECT_COMPONENTS: {
          actions: assign((context, event: any) => {
            if (!event || !event.ids) return context;
            return {
              ...context,
              selectedIds: event.ids
            };
          })
        },
        MOVE_COMPONENT: {
          actions: assign((context, event: any) => {
            if (!event || !event.id) return context;
            const newComponents = context.components.map(c =>
              c.id === event.id ? { ...c, x: event.x, y: event.y } : c
            );
            return {
              ...context,
              components: newComponents,
              history: [...context.history.slice(0, context.historyIndex + 1), newComponents],
              historyIndex: context.historyIndex + 1
            };
          })
        },
        GROUP_COMPONENTS: {
          actions: assign((context) => {
            if (context.selectedIds.length < 2) return context;
            const groupId = `group-${Date.now()}`;
            const group: Component = {
              id: groupId,
              type: 'group',
              x: 0,
              y: 0,
              componentIds: [...context.selectedIds],
              children: context.components.filter(c => context.selectedIds.includes(c.id))
            };
            const newComponents = context.components
              .filter(c => !context.selectedIds.includes(c.id))
              .concat(group);
            return {
              ...context,
              components: newComponents,
              selectedIds: [groupId],
              history: [...context.history.slice(0, context.historyIndex + 1), newComponents],
              historyIndex: context.historyIndex + 1
            };
          })
        },
        UNGROUP_COMPONENT: {
          actions: assign((context, event: any) => {
            if (!event || !event.id) return context;
            const group = context.components.find(c => c.id === event.id && c.type === 'group');
            if (!group || !group.children) return context;
            const newComponents = context.components
              .filter(c => c.id !== event.id)
              .concat(group.children);
            return {
              ...context,
              components: newComponents,
              selectedIds: group.children.map(c => c.id),
              history: [...context.history.slice(0, context.historyIndex + 1), newComponents],
              historyIndex: context.historyIndex + 1
            };
          })
        },
        UNDO: {
          actions: assign((context) => {
            if (context.historyIndex <= 0) return context;
            return {
              ...context,
              historyIndex: context.historyIndex - 1,
              components: context.history[context.historyIndex - 1]
            };
          })
        },
        REDO: {
          actions: assign((context) => {
            if (context.historyIndex >= context.history.length - 1) return context;
            return {
              ...context,
              historyIndex: context.historyIndex + 1,
              components: context.history[context.historyIndex + 1]
            };
          })
        },
        SYNC_STATE: {
          actions: assign((context, event: any) => {
            if (!event || !event.content) return context;
            if (JSON.stringify(context.components) === JSON.stringify(event.content)) return context;
            return {
              ...context,
              components: event.content,
              history: [...context.history.slice(0, context.historyIndex + 1), event.content],
              historyIndex: context.historyIndex + 1
            };
          })
        },
        SET_SCALE: {
          actions: assign((context, event: any) => {
            if (!event || event.scale === undefined) return context;
            return {
              ...context,
              scale: event.scale
            };
          })
        }
      }
    }
  }
});
