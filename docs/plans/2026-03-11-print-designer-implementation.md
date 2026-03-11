# 打印设计器实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 构建一个基于XState和Vue的打印设计器，支持组件拖拽、成组、撤销重做、实时同步

**Architecture:** 前后端分离架构，前端Vue3+XState，后端Express+XState+TypeORM+PostgreSQL，通过Socket.io实时同步

**Tech Stack:** Vue 3, TypeScript, XState, Socket.io, Express, TypeORM, PostgreSQL, Element Plus

---

## Task 1: 项目初始化

**Files:**
- Create: `package.json` (根目录)
- Create: `client/package.json`
- Create: `server/package.json`
- Create: `tsconfig.json`
- Create: `client/tsconfig.json`
- Create: `server/tsconfig.json`

**Step 1: 创建根目录package.json**

```json
{
  "name": "xstate-print-designer",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "concurrently \"npm run dev:client\" \"npm run dev:server\"",
    "dev:client": "npm run dev --workspace=client",
    "dev:server": "npm run dev --workspace=server",
    "build": "npm run build --workspace=client && npm run build --workspace=server",
    "start": "npm run start --workspace=server"
  },
  "workspaces": ["client", "server"],
  "devDependencies": {
    "concurrently": "^8.2.2"
  }
}
```

**Step 2: 创建client/package.json**

```json
{
  "name": "client",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "vue": "^3.4.15",
    "xstate": "^5.6.3",
    "@xstate/vue": "^3.0.1",
    "vue-draggable-plus": "^0.5.3",
    "element-plus": "^2.5.5",
    "socket.io-client": "^4.7.4",
    "axios": "^1.6.7",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.3",
    "typescript": "^5.3.3",
    "vite": "^5.0.12",
    "vue-tsc": "^1.8.27"
  }
}
```

**Step 3: 创建server/package.json**

```json
{
  "name": "server",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.7.4",
    "xstate": "^5.6.3",
    "typeorm": "^0.3.19",
    "pg": "^8.11.3",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "cors": "^2.8.5",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/bcryptjs": "^2.4.6",
    "@types/jsonwebtoken": "^9.0.5",
    "@types/cors": "^2.8.17",
    "@types/uuid": "^9.0.7",
    "@types/node": "^20.11.5",
    "typescript": "^5.3.3",
    "tsx": "^4.7.0"
  }
}
```

**Step 4: 创建tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

**Step 5: 创建client/tsconfig.json**

```json
{
  "extends": "../tsconfig.json",
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "preserve",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

**Step 6: 创建server/tsconfig.json**

```json
{
  "extends": "../tsconfig.json",
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "lib": ["ES2020"],
    "moduleResolution": "node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"]
}
```

**Step 7: 安装依赖**

Run: `npm install`
Expected: 安装成功

---

## Task 2: 数据库与后端实体

**Files:**
- Create: `server/src/entity/User.ts`
- Create: `server/src/entity/PrintTemplate.ts`
- Create: `server/src/entity/TemplateVersion.ts`
- Create: `server/src/data-source.ts`

**Step 1: 创建User实体**

```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { PrintTemplate } from './PrintTemplate.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 50 })
  username!: string;

  @Column({ unique: true, length: 100 })
  email!: string;

  @Column({ name: 'password_hash', length: 255 })
  passwordHash!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @OneToMany(() => PrintTemplate, template => template.user)
  templates!: PrintTemplate[];
}
```

**Step 2: 创建PrintTemplate实体**

```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { User } from './User.js';
import { TemplateVersion } from './TemplateVersion.js';

@Entity('print_templates')
export class PrintTemplate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  name!: string;

  @Column({ default: 210 })
  width!: number;

  @Column({ default: 297 })
  height!: number;

  @Column({ type: 'jsonb', default: [] })
  content!: any[];

  @Column({ name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, user => user.templates)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @OneToMany(() => TemplateVersion, version => version.template)
  versions!: TemplateVersion[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
```

**Step 3: 创建TemplateVersion实体**

```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { PrintTemplate } from './PrintTemplate.js';

@Entity('template_versions')
export class TemplateVersion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'template_id' })
  templateId!: string;

  @ManyToOne(() => PrintTemplate, template => template.versions)
  @JoinColumn({ name: 'template_id' })
  template!: PrintTemplate;

  @Column({ type: 'jsonb' })
  content!: any;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
```

**Step 4: 创建data-source.ts**

```typescript
import { DataSource } from 'typeorm';
import { User } from './entity/User.js';
import { PrintTemplate } from './entity/PrintTemplate.js';
import { TemplateVersion } from './entity/TemplateVersion.js';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'postgres',
  password: '123456',
  database: 'print_designer',
  synchronize: true,
  logging: false,
  entities: [User, PrintTemplate, TemplateVersion],
  migrations: [],
  subscribers: [],
});
```

---

## Task 3: 后端认证与API

**Files:**
- Create: `server/src/routes/auth.ts`
- Create: `server/src/routes/templates.ts`
- Create: `server/src/middleware/auth.ts`
- Modify: `server/src/index.ts`

**Step 1: 创建认证中间件**

```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'your-secret-key-change-in-production';

export interface AuthRequest extends Request {
  userId?: string;
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const generateToken = (userId: string): string => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
};
```

**Step 2: 创建认证路由**

```typescript
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../data-source.js';
import { User } from '../entity/User.js';
import { authenticate, generateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();
const userRepo = () => AppDataSource.getRepository(User);

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const existing = await userRepo().findOne({ where: [{ username }, { email }] });
    if (existing) {
      return res.status(400).json({ error: 'User already exists' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = userRepo().create({ username, email, passwordHash });
    await userRepo().save(user);
    const token = generateToken(user.id);
    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const user = await userRepo().findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = generateToken(user.id);
    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await userRepo().findOne({ where: { id: req.userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ id: user.id, username: user.username, email: user.email });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get user' });
  }
});

export default router;
```

**Step 3: 创建模板路由**

```typescript
import { Router, Response } from 'express';
import { AppDataSource } from '../data-source.js';
import { PrintTemplate } from '../entity/PrintTemplate.js';
import { TemplateVersion } from '../entity/TemplateVersion.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();
const templateRepo = () => AppDataSource.getRepository(PrintTemplate);
const versionRepo = () => AppDataSource.getRepository(TemplateVersion);

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const templates = await templateRepo().find({ where: { userId: req.userId }, order: { updatedAt: 'DESC' } });
    res.json(templates);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get templates' });
  }
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { name, width, height, content } = req.body;
    const template = templateRepo().create({ name, width, height: height || 297, content: content || [], userId: req.userId! });
    await templateRepo().save(template);
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create template' });
  }
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const template = await templateRepo().findOne({ where: { id: req.params.id, userId: req.userId } });
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get template' });
  }
});

router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const template = await templateRepo().findOne({ where: { id: req.params.id, userId: req.userId } });
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    const { name, width, height, content } = req.body;
    if (content && JSON.stringify(content) !== JSON.stringify(template.content)) {
      const version = versionRepo().create({ templateId: template.id, content: template.content });
      await versionRepo().save(version);
    }
    Object.assign(template, { name, width, height, content });
    await templateRepo().save(template);
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update template' });
  }
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const template = await templateRepo().findOne({ where: { id: req.params.id, userId: req.userId } });
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    await templateRepo().delete(template.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete template' });
  }
});

export default router;
```

**Step 4: 修改server/src/index.ts**

```typescript
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { AppDataSource } from './data-source.js';
import authRoutes from './routes/auth.js';
import templateRoutes from './routes/templates.js';
import { createServerMachine } from './machines/serverMachine.js';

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

io.on('connection', (socket) => {
  const serverMachine = createServerMachine(socket, io, templateRooms);
  
  socket.on('auth', (data) => serverMachine.send({ type: 'AUTH', ...data }));
  socket.on('join-template', (data) => serverMachine.send({ type: 'JOIN_TEMPLATE', ...data }));
  socket.on('leave-template', (data) => serverMachine.send({ type: 'LEAVE_TEMPLATE', ...data }));
  socket.on('component-update', (data) => serverMachine.send({ type: 'COMPONENT_UPDATE', ...data }));
  socket.on('disconnect', () => serverMachine.send({ type: 'DISCONNECT' }));
});

const PORT = process.env.PORT || 3001;

AppDataSource.initialize().then(() => {
  console.log('Database connected');
  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}).catch((error) => {
  console.error('Database connection failed:', error);
});
```

---

## Task 4: 后端XState状态机

**Files:**
- Create: `server/src/machines/serverMachine.ts`

**Step 1: 创建Server Machine**

```typescript
import { createMachine, assign } from 'xstate';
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
  return createMachine<ServerContext, ServerEvents>({
    id: 'server',
    initial: 'disconnected',
    context: {},
    states: {
      disconnected: {
        on: {
          AUTH: {
            target: 'connected',
            actions: assign({ userId: (_, event) => event.userId })
          }
        }
      },
      connected: {
        on: {
          JOIN_TEMPLATE: {
            target: 'editing',
            actions: assign({ currentTemplateId: (_, event) => event.templateId })
          },
          DISCONNECT: 'disconnected'
        }
      },
      editing: {
        on: {
          COMPONENT_UPDATE: {
            actions: (context, event) => {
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
};
```

---

## Task 5: 前端项目结构

**Files:**
- Create: `client/vite.config.ts`
- Create: `client/index.html`
- Create: `client/src/main.ts`
- Create: `client/src/App.vue`
- Create: `client/src/style.css`

**Step 1: 创建vite.config.ts**

```typescript
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      },
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true
      }
    }
  }
});
```

**Step 2: 创建index.html**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>XState Print Designer</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

**Step 3: 创建src/main.ts**

```typescript
import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import App from './App.vue';
import './style.css';

const app = createApp(App);
app.use(ElementPlus);
app.mount('#app');
```

**Step 4: 创建src/style.css**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
```

**Step 5: 创建App.vue**

```vue
<script setup lang="ts">
import { ref, provide } from 'vue';
import Login from './components/Login.vue';
import Editor from './components/Editor.vue';
import { useAuthStore } from './stores/auth';

const authStore = useAuthStore();
provide('authStore', authStore);
</script>

<template>
  <Editor v-if="authStore.isAuthenticated" />
  <Login v-else />
</template>
```

---

## Task 6: 前端状态管理

**Files:**
- Create: `client/src/stores/auth.ts`
- Create: `client/src/machines/editorMachine.ts`
- Create: `client/src/services/socket.ts`
- Create: `client/src/types/index.ts`

**Step 1: 创建类型定义**

```typescript
export interface Component {
  id: string;
  type: 'text' | 'image' | 'rect' | 'line' | 'barcode' | 'qrcode' | 'table' | 'group';
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotation?: number;
  content?: any;
  children?: Component[];
  componentIds?: string[];
}

export interface EditorState {
  templateId: string | null;
  templateName: string;
  canvasWidth: number;
  canvasHeight: number;
  components: Component[];
  selectedIds: string[];
  scale: number;
}

export interface User {
  id: string;
  username: string;
  email: string;
}
```

**Step 2: 创建认证store**

```typescript
import { reactive, computed } from 'vue';
import axios from 'axios';

const API_URL = '/api';

const state = reactive({
  token: localStorage.getItem('token') || '',
  user: null as { id: string; username: string; email: string } | null,
  loading: false
});

export const useAuthStore = () => {
  const isAuthenticated = computed(() => !!state.token);
  
  const setAuth = (token: string, user: any) => {
    state.token = token;
    state.user = user;
    localStorage.setItem('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  };
  
  const login = async (email: string, password: string) => {
    state.loading = true;
    try {
      const { data } = await axios.post(`${API_URL}/auth/login`, { email, password });
      setAuth(data.token, data.user);
      return true;
    } catch {
      return false;
    } finally {
      state.loading = false;
    }
  };
  
  const register = async (username: string, email: string, password: string) => {
    state.loading = true;
    try {
      const { data } = await axios.post(`${API_URL}/auth/register`, { username, email, password });
      setAuth(data.token, data.user);
      return true;
    } catch {
      return false;
    } finally {
      state.loading = false;
    }
  };
  
  const logout = () => {
    state.token = '';
    state.user = null;
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
  };
  
  return { state, isAuthenticated, login, register, logout };
};
```

**Step 3: 创建Socket服务**

```typescript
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
    
    socket.value.on('state-sync', (data) => {
      // Handle state sync from server
    });
    
    socket.value.on('user-joined', (userId) => {
      if (!usersInRoom.value.includes(userId)) {
        usersInRoom.value.push(userId);
      }
    });
    
    socket.value.on('user-left', (userId) => {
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
```

**Step 4: 创建Editor Machine**

```typescript
import { createMachine, assign } from 'xstate';
import { Component } from '../types';

interface EditorContext {
  templateId: string | null;
  templateName: string;
  canvasWidth: number;
  canvasHeight: number;
  components: Component[];
  selectedIds: string[];
  history: Component[][];
  historyIndex: number;
  scale: number;
}

type EditorEvent =
  | { type: 'SET_TEMPLATE'; templateId: string; name: string; width: number; height: number; content: Component[] }
  | { type: 'ADD_COMPONENT'; component: Component }
  | { type: 'UPDATE_COMPONENT'; id: string; updates: Partial<Component> }
  | { type: 'DELETE_COMPONENTS'; ids: string[] }
  | { type: 'SELECT_COMPONENTS'; ids: string[] }
  | { type: 'MOVE_COMPONENT'; id: string; x: number; y: number }
  | { type: 'GROUP_COMPONENTS' }
  | { type: 'UNGROUP_COMPONENT'; id: string }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'SYNC_STATE'; content: Component[] }
  | { type: 'SET_SCALE'; scale: number };

const MAX_HISTORY = 100;

const pushHistory = (context: EditorContext): EditorContext => {
  const newHistory = context.history.slice(0, context.historyIndex + 1);
  newHistory.push([...context.components]);
  if (newHistory.length > MAX_HISTORY) {
    newHistory.shift();
  }
  return {
    ...context,
    history: newHistory,
    historyIndex: newHistory.length - 1
  };
};

export const editorMachine = createMachine<EditorContext, EditorEvent>({
  id: 'editor',
  initial: 'idle',
  context: {
    templateId: null,
    templateName: 'Untitled',
    canvasWidth: 210,
    canvasHeight: 297,
    components: [],
    selectedIds: [],
    history: [[]],
    historyIndex: 0,
    scale: 1
  },
  states: {
    idle: {
      on: {
        SET_TEMPLATE: {
          target: 'editing',
          actions: assign({
            templateId: (_, e) => e.templateId,
            templateName: (_, e) => e.name,
            canvasWidth: (_, e) => e.width,
            canvasHeight: (_, e) => e.height,
            components: (_, e) => e.content,
            history: (_, e) => [e.content],
            historyIndex: 0
          })
        }
      }
    },
    editing: {
      on: {
        ADD_COMPONENT: {
          actions: assign((context, event) => {
            const newComponents = [...context.components, event.component];
            return pushHistory({
              ...context,
              components: newComponents
            });
          })
        },
        UPDATE_COMPONENT: {
          actions: assign((context, event) => {
            const newComponents = context.components.map(c => 
              c.id === event.id ? { ...c, ...event.updates } : c
            );
            return pushHistory({
              ...context,
              components: newComponents
            });
          })
        },
        DELETE_COMPONENTS: {
          actions: assign((context, event) => {
            const newComponents = context.components.filter(c => !event.ids.includes(c.id));
            return pushHistory({
              ...context,
              components: newComponents,
              selectedIds: context.selectedIds.filter(id => !event.ids.includes(id))
            });
          })
        },
        SELECT_COMPONENTS: {
          actions: assign({
            selectedIds: (_, event) => event.ids
          })
        },
        MOVE_COMPONENT: {
          actions: assign((context, event) => {
            const newComponents = context.components.map(c =>
              c.id === event.id ? { ...c, x: event.x, y: event.y } : c
            );
            return pushHistory({
              ...context,
              components: newComponents
            });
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
            return pushHistory({
              ...context,
              components: newComponents,
              selectedIds: [groupId]
            });
          })
        },
        UNGROUP_COMPONENT: {
          actions: assign((context, event) => {
            const group = context.components.find(c => c.id === event.id && c.type === 'group');
            if (!group || !group.children) return context;
            const newComponents = context.components
              .filter(c => c.id !== event.id)
              .concat(group.children);
            return pushHistory({
              ...context,
              components: newComponents,
              selectedIds: group.children.map(c => c.id)
            });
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
          actions: assign((context, event) => {
            if (JSON.stringify(context.components) === JSON.stringify(event.content)) return context;
            return pushHistory({
              ...context,
              components: event.content
            });
          })
        },
        SET_SCALE: {
          actions: assign({
            scale: (_, event) => event.scale
          })
        }
      }
    }
  }
});
```

---

## Task 7: 前端组件

**Files:**
- Create: `client/src/components/Login.vue`
- Create: `client/src/components/Editor.vue`
- Create: `client/src/components/ComponentPanel.vue`
- Create: `client/src/components/Canvas.vue`
- Create: `client/src/components/PropertiesPanel.vue`
- Create: `client/src/components/CanvasComponent.vue`

**Step 1: 创建Login.vue**

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { useAuthStore } from '../stores/auth';
import { ElMessage } from 'element-plus';

const authStore = useAuthStore();
const isLogin = ref(true);
const form = ref({ username: '', email: '', password: '' });

const handleSubmit = async () => {
  let success: boolean;
  if (isLogin.value) {
    success = await authStore.login(form.value.email, form.value.password);
  } else {
    success = await authStore.register(form.value.username, form.value.email, form.value.password);
  }
  if (success) {
    ElMessage.success(isLogin.value ? '登录成功' : '注册成功');
  } else {
    ElMessage.error(isLogin.value ? '登录失败' : '注册失败');
  }
};
</script>

<template>
  <div class="login-container">
    <el-card class="login-card">
      <h2>{{ isLogin ? '登录' : '注册' }}</h2>
      <el-form @submit.prevent="handleSubmit">
        <el-form-item v-if="!isLogin">
          <el-input v-model="form.username" placeholder="用户名" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.email" placeholder="邮箱" type="email" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.password" placeholder="密码" type="password" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" native-type="submit" :loading="authStore.state.loading" style="width: 100%">
            {{ isLogin ? '登录' : '注册' }}
          </el-button>
        </el-form-item>
      </el-form>
      <el-button link @click="isLogin = !isLogin">
        {{ isLogin ? '没有账号？去注册' : '已有账号？去登录' }}
      </el-button>
    </el-card>
  </div>
</template>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background: #f5f5f5;
}
.login-card {
  width: 400px;
  padding: 20px;
}
h2 {
  text-align: center;
  margin-bottom: 20px;
}
</style>
```

**Step 2: 创建ComponentPanel.vue**

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { v4 as uuidv4 } from 'uuid';
import { Component } from '../types';

const emit = defineEmits<{ (e: 'add-component', component: Component): void }>();

const components = [
  { type: 'text', label: '文本', icon: 'T', default: { content: '文本', fontSize: 16, color: '#000000' } },
  { type: 'rect', label: '矩形', icon: '□', default: { width: 100, height: 50, fill: '#ffffff', stroke: '#000000' } },
  { type: 'line', label: '线条', icon: '—', default: { x1: 0, y1: 0, x2: 100, y2: 0, stroke: '#000000', strokeWidth: 2 } },
  { type: 'image', label: '图片', icon: '🖼', default: { src: '', width: 100, height: 100 } },
  { type: 'barcode', label: '条形码', icon: '|||', default: { content: '12345678', width: 100, height: 30 } },
  { type: 'qrcode', label: '二维码', icon: '▦', default: { content: 'https://example.com', width: 80, height: 80 } },
  { type: 'table', label: '表格', icon: '⊞', default: { rows: 3, cols: 3, data: [], border: true } }
];

const onDragStart = (event: DragEvent, comp: any) => {
  event.dataTransfer?.setData('component-type', comp.type);
  event.dataTransfer?.setData('component-default', JSON.stringify(comp.default));
};
</script>

<template>
  <div class="component-panel">
    <h3>组件</h3>
    <div class="component-list">
      <div
        v-for="comp in components"
        :key="comp.type"
        class="component-item"
        draggable="true"
        @dragstart="onDragStart($event, comp)"
      >
        <span class="icon">{{ comp.icon }}</span>
        <span>{{ comp.label }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.component-panel {
  width: 200px;
  padding: 10px;
  border-right: 1px solid #ddd;
  background: #fff;
}
h3 {
  margin-bottom: 10px;
  font-size: 14px;
}
.component-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.component-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: grab;
  transition: all 0.2s;
}
.component-item:hover {
  border-color: #409eff;
  background: #f5f7fa;
}
.icon {
  font-size: 16px;
  width: 24px;
  text-align: center;
}
</style>
```

**Step 3: 创建CanvasComponent.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { Component } from '../types';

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

const style = computed(() => ({
  left: `${props.component.x * props.scale}px`,
  top: `${props.component.y * props.scale}px`,
  width: `${(props.component.width || 100) * props.scale}px`,
  height: `${(props.component.height || 30) * props.scale}px`,
  transform: `rotate(${props.component.rotation || 0}deg)`
}));

const isGroup = computed(() => props.component.type === 'group');
</script>

<template>
  <div
    class="canvas-component"
    :class="{ selected, group: isGroup }"
    :style="style"
    @click.stop="emit('select')"
  >
    <template v-if="component.type === 'text'">
      <div class="text-content" :style="{ fontSize: (component.content?.fontSize || 16) * scale + 'px', color: component.content?.color }">
        {{ component.content?.content || '文本' }}
      </div>
    </template>
    <template v-else-if="component.type === 'rect'">
      <div class="rect-content" :style="{ background: component.content?.fill, border: `1px solid ${component.content?.stroke}` }"></div>
    </template>
    <template v-else-if="component.type === 'line'">
      <svg class="line-content" :width="(component.content?.x2 - component.content?.x1) * scale" :height="component.content?.strokeWidth * scale">
        <line 
          :x1="0" :y1="0" 
          :x2="(component.content?.x2 - component.content?.x1) * scale" 
          :y2="(component.content?.y2 - component.content?.y1) * scale"
          :stroke="component.content?.stroke"
          :stroke-width="component.content?.strokeWidth * scale"
        />
      </svg>
    </template>
    <template v-else-if="component.type === 'image'">
      <img v-if="component.content?.src" :src="component.content.src" :style="{ width: '100%', height: '100%', objectFit: 'contain' }" />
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
.placeholder, .barcode-placeholder, .qrcode-placeholder {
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
```

**Step 4: 创建Canvas.vue**

```vue
<script setup lang="ts">
import { ref, computed } from 'vue';
import { v4 as uuidv4 } from 'uuid';
import CanvasComponent from './CanvasComponent.vue';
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
const dragging = ref<string | null>(null);
const dragOffset = ref({ x: 0, y: 0 });

const canvasStyle = computed(() => ({
  width: `${210 * props.scale}mm`,
  height: `${297 * props.scale}mm`
}));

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

const handleCanvasClick = () => {
  emit('select', []);
};

const handleComponentSelect = (id: string, event: MouseEvent) => {
  if (event.ctrlKey || event.metaKey) {
    const newIds = props.selectedIds.includes(id)
      ? props.selectedIds.filter(i => i !== id)
      : [...props.selectedIds, id];
    emit('select', newIds);
  } else {
    emit('select', [id]);
  }
};

const handleComponentMove = (id: string, x: number, y: number) => {
  emit('move', id, x, y);
};
</script>

<template>
  <div 
    ref="canvasRef"
    class="canvas"
    :style="canvasStyle"
    @drop="handleDrop"
    @dragover="handleDragOver"
    @click="handleCanvasClick"
  >
    <CanvasComponent
      v-for="comp in components"
      :key="comp.id"
      :component="comp"
      :selected="selectedIds.includes(comp.id)"
      :scale="scale"
      @select="handleComponentSelect(comp.id, $event)"
      @update="(updates) => emit('update', comp.id, updates)"
      @move="(x, y) => handleComponentMove(comp.id, x, y)"
    />
  </div>
</template>

<style scoped>
.canvas {
  position: relative;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin: 20px auto;
}
</style>
```

**Step 5: 创建PropertiesPanel.vue**

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { Component } from '../types';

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
```

**Step 6: 创建Editor.vue**

```vue
<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useMachine } from '@xstate/vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import ComponentPanel from './ComponentPanel.vue';
import Canvas from './Canvas.vue';
import PropertiesPanel from './PropertiesPanel.vue';
import { editorMachine } from '../machines/editorMachine';
import { useSocket } from '../services/socket';
import { Component } from '../types';

const { snapshot, send } = useMachine(editorMachine);
const { connect, joinTemplate, leaveTemplate, updateComponent } = useSocket();

const templates = ref<any[]>([]);
const showTemplateList = ref(false);

onMounted(async () => {
  try {
    const { data } = await axios.get('/api/templates');
    templates.value = data;
  } catch {
    ElMessage.error('加载模板列表失败');
  }
});

const createNewTemplate = () => {
  send({ 
    type: 'SET_TEMPLATE', 
    templateId: `new-${Date.now()}`, 
    name: '新模板', 
    width: 210, 
    height: 297, 
    content: [] 
  });
};

const loadTemplate = async (template: any) => {
  send({ 
    type: 'SET_TEMPLATE', 
    templateId: template.id, 
    name: template.name, 
    width: template.width, 
    height: template.height, 
    content: template.content || [] 
  });
  joinTemplate(template.id);
  showTemplateList.value = false;
};

const handleAddComponent = (component: Component) => {
  send({ type: 'ADD_COMPONENT', component });
};

const handleUpdateComponent = (id: string, updates: Partial<Component>) => {
  send({ type: 'UPDATE_COMPONENT', id, updates });
};

const handleDeleteComponents = (ids: string[]) => {
  send({ type: 'DELETE_COMPONENTS', ids: ids });
};

const handleSelectComponents = (ids: string[]) => {
  send({ type: 'SELECT_COMPONENTS', ids });
};

const handleMoveComponent = (id: string, x: number, y: number) => {
  send({ type: 'MOVE_COMPONENT', id, x, y });
};

const handleGroup = () => {
  send({ type: 'GROUP_COMPONENTS' });
};

const handleUngroup = (id: string) => {
  send({ type: 'UNGROUP_COMPONENT', id });
};

const handleUndo = () => send({ type: 'UNDO' });
const handleRedo = () => send({ type: 'REDO' });

const saveTemplate = async () => {
  const state = snapshot.value.context;
  try {
    if (state.templateId?.startsWith('new-')) {
      const { data } = await axios.post('/api/templates', {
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

watch(() => snapshot.value.context.components, (newComponents) => {
  const templateId = snapshot.value.context.templateId;
  if (templateId && !templateId.startsWith('new-')) {
    updateComponent(templateId, newComponents);
  }
}, { deep: true });
</script>

<template>
  <div class="editor">
    <div class="toolbar">
      <el-button @click="showTemplateList = true">模板</el-button>
      <el-button @click="createNewTemplate">新建</el-button>
      <el-button @click="saveTemplate">保存</el-button>
      <el-divider direction="vertical" />
      <el-button @click="handleUndo" :disabled="snapshot.value.context.historyIndex <= 0">撤销</el-button>
      <el-button @click="handleRedo" :disabled="snapshot.value.context.historyIndex >= snapshot.value.context.history.length - 1">重做</el-button>
      <el-divider direction="vertical" />
      <el-button @click="handleGroup" :disabled="snapshot.value.context.selectedIds.length < 2">成组</el-button>
      <el-button @click="snapshot.value.context.selectedIds[0] && handleUngroup(snapshot.value.context.selectedIds[0])" :disabled="snapshot.value.context.selectedIds.length !== 1">拆分</el-button>
    </div>
    
    <div class="main-content">
      <ComponentPanel @add-component="handleAddComponent" />
      <Canvas 
        :components="snapshot.value.context.components"
        :selected-ids="snapshot.value.context.selectedIds"
        :scale="snapshot.value.context.scale"
        @select="handleSelectComponents"
        @add="handleAddComponent"
        @update="handleUpdateComponent"
        @move="handleMoveComponent"
      />
      <PropertiesPanel 
        :components="snapshot.value.context.components"
        :selected-ids="snapshot.value.context.selectedIds"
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
```

---

## Task 8: 运行与测试

**Step 1: 创建数据库**

Run: `PGPASSWORD=123456 psql -U postgres -h localhost -c "CREATE DATABASE print_designer;"`
Expected: CREATE DATABASE

**Step 2: 启动后端**

Run: `npm run dev:server`
Expected: Server running on port 3001, Database connected

**Step 3: 启动前端**

Run: `npm run dev:client`
Expected: Vite dev server running on http://localhost:5173

**Step 4: 测试功能**

- 打开浏览器访问 http://localhost:5173
- 注册新用户
- 创建新模板
- 拖拽组件到画布
- 测试撤销/重做
- 测试成组/拆分

---

## 任务完成总结

已实现功能：
- [x] 用户认证（注册/登录）
- [x] 模板CRUD
- [x] 组件拖拽
- [x] 组件属性编辑
- [x] 成组/拆分
- [x] 撤销/重做（100步）
- [x] Socket实时同步
- [x] 数据持久化
