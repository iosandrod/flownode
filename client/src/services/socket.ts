import { io, Socket } from 'socket.io-client';
import { ref } from 'vue';

const socket = ref<Socket | null>(null);
const connected = ref(false);
const usersInRoom = ref<string[]>([]);

export const useSocket = () => {
  const connect = (token: string) => {
    socket.value = io('/', {
      auth: { token }
    });
    
    socket.value.on('connect', () => {
      connected.value = true;
    });
    
    socket.value.on('disconnect', () => {
      connected.value = false;
    });
    
    socket.value.on('state-sync', (data: any) => {
      // Handle state sync from server
    });
    
    socket.value.on('user-joined', (userId: string) => {
      if (!usersInRoom.value.includes(userId)) {
        usersInRoom.value.push(userId);
      }
    });
    
    socket.value.on('user-left', (userId: string) => {
      usersInRoom.value = usersInRoom.value.filter(id => id !== userId);
    });
  };
  
  const disconnect = () => {
    socket.value?.disconnect();
    socket.value = null;
  };
  
  const joinTemplate = (templateId: string) => {
    socket.value?.emit('join-template', { templateId });
  };
  
  const leaveTemplate = (templateId: string) => {
    socket.value?.emit('leave-template', { templateId });
  };
  
  const updateComponent = (templateId: string, content: any[]) => {
    socket.value?.emit('component-update', { templateId, content });
  };
  
  return { socket, connected, usersInRoom, connect, disconnect, joinTemplate, leaveTemplate, updateComponent };
};
