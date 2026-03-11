# 打印设计器系统设计文档

## 1. 项目概述

**项目名称**: XState Print Designer
**项目类型**: 全栈Web应用（前端+后端）
**核心功能**: 基于Web的可视化打印设计器，支持组件拖拽、成组、撤销重做、实时同步
**目标用户**: 需要创建自定义打印模板的用户

## 2. 技术架构

### 2.1 前端技术栈
- **框架**: Vue 3 + Composition API + TypeScript
- **状态管理**: XState（前端状态机）
- **拖拽库**: vue-draggable-plus
- **Socket通信**: socket.io-client
- **UI组件**: Element Plus
- **构建工具**: Vite

### 2.2 后端技术栈
- **运行时**: Node.js + Express
- **状态管理**: XState（后端状态机）
- **ORM**: TypeORM
- **数据库**: PostgreSQL
- **Socket通信**: socket.io
- **认证**: JWT + bcrypt

### 2.3 系统架构
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Vue 3     │────▶│  Socket.io  │◀────│   Express   │
│  Frontend   │     │   Bridge    │     │   Backend   │
└──────┬──────┘     └─────────────┘     └──────┬──────┘
       │                                       │
       ▼                                       ▼
┌─────────────┐                        ┌─────────────┐
│  XState     │                        │  XState     │
│  Client     │                        │  Server     │
│  Machine    │                        │  Machine    │
└─────────────┘                        └──────┬──────┘
                                               │
                                               ▼
                                        ┌─────────────┐
                                        │  TypeORM    │
                                        │  PostgreSQL │
                                        └─────────────┘
```

## 3. 数据库设计

### 3.1 用户表 (users)
| 字段 | 类型 | 描述 |
|------|------|------|
| id | UUID | 主键 |
| username | VARCHAR(50) | 用户名（唯一） |
| email | VARCHAR(100) | 邮箱（唯一） |
| password_hash | VARCHAR(255) | 密码哈希 |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

### 3.2 打印模板表 (print_templates)
| 字段 | 类型 | 描述 |
|------|------|------|
| id | UUID | 主键 |
| name | VARCHAR(100) | 模板名称 |
| width | INTEGER | 画布宽度(mm) |
| height | INTEGER | 画布高度(mm) |
| content | JSONB | 模板内容（组件数据） |
| user_id | UUID | 所属用户ID |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

### 3.3 模板版本表 (template_versions)
| 字段 | 类型 | 描述 |
|------|------|------|
| id | UUID | 主键 |
| template_id | UUID | 模板ID |
| content | JSONB | 版本内容快照 |
| created_at | TIMESTAMP | 创建时间 |

## 4. 前端功能设计

### 4.1 状态机设计（Editor Machine）

```typescript
// 状态定义
states: {
  idle: {},           // 初始状态
  editing: {},        // 编辑中
  dragging: {},       // 拖拽中
  grouping: {},       // 成组中
  loading: {},        // 加载中
  saving: {}          // 保存中
}

// 事件类型
events: {
  ADD_COMPONENT,      // 添加组件
  UPDATE_COMPONENT,   // 更新组件
  DELETE_COMPONENT,   // 删除组件
  SELECT_COMPONENT,   // 选中组件
  MOVE_COMPONENT,     // 移动组件
  GROUP_COMPONENTS,   // 成组
  UNGROUP_COMPONENT,  // 取消成组
  UNDO,               // 撤销
  REDO,               // 重做
  SAVE,               // 保存
  LOAD,               // 加载
  SYNC_STATE          // 同步状态
}
```

### 4.2 撤销重做实现
- 使用命令模式记录操作历史
- 维护两个栈：undoStack 和 redoStack
- 最大记录100步操作

### 4.3 组件类型
| 类型 | 描述 | 属性 |
|------|------|------|
| text | 文本 | content, fontSize, fontWeight, color |
| image | 图片 | src, width, height |
| rect | 矩形 | width, height, fill, stroke |
| line | 线条 | x1, y1, x2, y2, strokeWidth |
| barcode | 条形码 | content, format, width, height |
| qrcode | 二维码 | content, width, height |
| table | 表格 | rows, columns, data, border |
| group | 组 | componentIds, children |

### 4.4 拖拽功能
- 从左侧组件栏拖拽到画布
- 画布内组件自由拖拽
- 调整组件大小（8个锚点）
- 对齐辅助线

### 4.5 成组功能
- 选中多个组件后点击"成组"
- 组内组件整体移动
- 可拆分 组

## 5. 后端状态机设计

### 5.1 Session Machine

```typescript
states: {
  disconnected: {},   // 断开连接
  authenticating: {}, // 认证中
  connected: {},      // 已连接
  editing: {}         // 编辑中
}

events: {
  CONNECT,            // 连接
  AUTHENTICATE,       // 认证
  DISCONNECT,         // 断开
  SYNC,               // 同步
  BROADCAST           // 广播
}
```

### 5.2 Socket事件
| 事件 | 方向 | 描述 |
|------|------|------|
| auth | C→S | 用户认证 |
| join-template | C→S | 加入模板编辑 |
| leave-template | C→S | 离开模板编辑 |
| component-update | C→S | 组件更新 |
| state-sync | S→C | 状态同步 |
| user-joined | S→C | 用户加入通知 |
| user-left | S→C | 用户离开通知 |

## 6. 认证流程

1. 用户注册 → 存储密码哈希 → 返回token
2. 用户登录 → 验证密码 → 返回JWT token
3. Socket连接 → 验证token → 建立连接

## 7. API设计

### 7.1 认证接口
- POST /api/auth/register - 注册
- POST /api/auth/login - 登录
- GET /api/auth/me - 获取当前用户

### 7.2 模板接口
- GET /api/templates - 获取用户模板列表
- POST /api/templates - 创建模板
- GET /api/templates/:id - 获取模板详情
- PUT /api/templates/:id - 更新模板
- DELETE /api/templates/:id - 删除模板

## 8. 验收标准

- [ ] 用户可以注册、登录
- [ ] 可以创建、编辑、删除模板
- [ ] 可以拖拽组件到画布
- [ ] 可以移动、缩放、删除组件
- [ ] 可以成组、拆分组件
- [ ] 支持撤销/重做（至少50步）
- [ ] 多用户实时同步编辑状态
- [ ] 数据持久化到PostgreSQL
