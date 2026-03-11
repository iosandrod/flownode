import { createMachine, assign, interpret } from 'xstate';
import { Socket, Server } from 'socket.io';

interface ServerContext {
  userId?: string;
  currentTemplateId?: string;
}

interface ServerEvent {
  type: 'AUTH';
  token: string;
}

interface JoinTemplateEvent {
  type: 'JOIN_TEMPLATE';
  templateId: string;
}

interface LeaveTemplateEvent {
  type: 'LEAVE_TEMPLATE';
  templateId: string;
}

interface ComponentUpdateEvent {
  type: 'COMPONENT_UPDATE';
  templateId: string;
  content: any[];
}

type ServerEvents = ServerEvent | JoinTemplateEvent | LeaveTemplateEvent | ComponentUpdateEvent | { type: 'DISCONNECT' };

export const createServerMachine = (
  socket: Socket, 
  io: Server, 
  templateRooms: Map<string, Set<string>>
) => {
  const machine = createMachine<ServerContext>({
    id: 'server',
    initial: 'disconnected',
    context: {},
    states: {
      disconnected: {
        on: {
          AUTH: {
            target: 'connected',
            actions: assign({ userId: () => 'user' })
          }
        }
      },
      connected: {
        on: {
          JOIN_TEMPLATE: {
            target: 'editing',
            actions: assign({ currentTemplateId: (_, event: any) => event.templateId })
          },
          DISCONNECT: 'disconnected'
        }
      },
      editing: {
        on: {
          COMPONENT_UPDATE: {
            actions: (_, event: any) => {
              const room = event.templateId;
              socket.to(room).emit('state-sync', { content: event.content });
            }
          },
          LEAVE_TEMPLATE: {
            target: 'connected',
            actions: assign({ currentTemplateId: undefined })
          },
          DISCONNECT: 'disconnected'
        }
      }
    }
  });
  
  const service = interpret(machine).start();
  return service;
};
