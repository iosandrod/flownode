import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { initDatabase } from './init-db';
import authRoutes from './routes/auth';
import templateRoutes from './routes/templates';
import { createServerMachine } from './machines/serverMachine';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/templates', templateRoutes);

const templateRooms = new Map<string, Set<string>>();

io.on('connection', (socket: any) => {
  const serverMachine = createServerMachine(socket, io, templateRooms);
  
  socket.on('auth', (data: any) => serverMachine.send({ type: 'AUTH', ...data }));
  socket.on('join-template', (data: any) => serverMachine.send({ type: 'JOIN_TEMPLATE', ...data }));
  socket.on('leave-template', (data: any) => serverMachine.send({ type: 'LEAVE_TEMPLATE', ...data }));
  socket.on('component-update', (data: any) => serverMachine.send({ type: 'COMPONENT_UPDATE', ...data }));
  socket.on('disconnect', () => serverMachine.send({ type: 'DISCONNECT' }));
});

const PORT = process.env.PORT || 3001;

initDatabase().then(() => {
  console.log('Database initialized');
  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}).catch((error) => {
  console.error('Database initialization failed:', error);
});
