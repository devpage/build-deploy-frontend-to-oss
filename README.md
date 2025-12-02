# Vendor Engine - 前端项目自动化构建发布平台

一个功能完善的前端项目 CI/CD 平台，支持 GitHub/GitLab 代码拉取、Docker 容器化构建、多云 OSS 发布。

## 📋 目录

- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [快速开始](#快速开始)
- [数据库说明](#数据库说明)
- [环境配置](#环境配置)
- [使用指南](#使用指南)
- [常用命令](#常用命令)
- [故障排查](#故障排查)

## ✨ 功能特性

- 🚀 **自动化构建** - 支持 npm/yarn/pnpm，Docker 容器隔离构建
- 🐳 **Docker 集成** - 容器化构建环境，缓存优化，构建速度提升 80%+
- 📦 **多云 OSS** - 支持七牛云、阿里云 OSS、腾讯云 COS 统一配置管理
- 🔄 **实时日志** - WebSocket 实时推送构建日志，全程可视化
- 👥 **用户管理** - JWT 认证，角色权限控制
- 📊 **项目管理** - 项目配置、构建记录、部署历史一目了然
- 🔙 **版本回滚** - 一键回滚到历史版本
- 📝 **日志系统** - 完善的日志管理，按日期轮转，自动清理

## 🛠 技术栈

### 后端
- **Node.js 18+** + **TypeScript** - 运行时和开发语言
- **Express** - Web 框架
- **TypeORM** - ORM 框架，自动同步数据库结构
- **PostgreSQL 15** - 主数据库
- **Redis 7** - 缓存和任务队列
- **Socket.IO** - WebSocket 实时通信
- **Docker** - 容器化构建引擎
- **Winston** - 日志管理（支持日志轮转）

### 前端
- **React 18** + **TypeScript** - UI 框架
- **Ant Design 5** - UI 组件库
- **Vite 5** - 构建工具
- **React Router 6** - 路由管理
- **Zustand** - 轻量级状态管理
- **Socket.IO Client** - 实时通信

### 基础设施
- **PostgreSQL** (Docker容器: vendor-postgres, 端口: 5432)
- **Redis** (Docker容器: vendor-redis, 端口: 6379)
- **Docker Engine** - 构建容器运行环境

## 🚀 快速开始

### 前置要求

```bash
# 必需软件
- Node.js >= 18.0.0
- Docker >= 20.10
- Docker Compose >= 2.0

# 验证安装
node --version
docker --version
docker-compose --version
```

### 1️⃣ 克隆项目

```bash
git clone <repository-url>
cd vendor-engine
```

### 2️⃣ 启动基础服务

```bash
# 启动 PostgreSQL 和 Redis
docker-compose up -d

# 验证服务状态
docker-compose ps

# 应该看到两个服务都是 Up 状态
# vendor-postgres    running
# vendor-redis       running
```

**验证数据库连接：**

```bash
# PostgreSQL
docker exec vendor-postgres psql -U vendor -d vendor_engine -c "SELECT version();"

# Redis
docker exec vendor-redis redis-cli ping
# 应该返回：PONG
```

### 3️⃣ 配置并启动后端

```bash
cd backend

# 安装依赖
npm install

# 复制环境变量配置文件
cp .env.example .env

# 启动后端服务（开发模式）
npm run dev
```

**后端将在 http://localhost:4000 启动**

首次启动时，TypeORM 会自动创建所有数据库表和默认管理员账号。

### 4️⃣ 配置并启动前端

打开新终端窗口：

```bash
cd frontend

# 安装依赖
npm install

# 启动前端开发服务器
npm run dev
```

**前���将在 http://localhost:3000 启动**（如果端口占用会自动使用 3001）

### 5️⃣ 登录系统

访问 http://localhost:3000

**默认管理员账号：**
```
用户名：admin
密码：admin123
```

**⚠️ 首次登录后请立即修改密码！**

## 🗄 数据库说明

### 数据库连接信息

```
主机：localhost
端口：5432
数据库：vendor_engine
用户名：vendor
密码：vendor123
```

### 数据库表结构

系统包含 6 张核心表，首次启动时自动创建：

#### 1. users - 用户表
```sql
字段说明：
- id: UUID主键
- username: 用户名（唯一）
- email: 邮箱（唯一）
- password: 密码（bcrypt加密）
- role: 角色（admin/user）
- isActive: 是否激活
- createdAt, updatedAt: 时间戳
```

#### 2. oss_configs - OSS 配置表
```sql
字段说明：
- id: UUID主键
- name: 配置名称（如"生产环境-七牛云"）
- provider: 云服务商（qiniu/aliyun/tencent）
- config: JSONB配置（AccessKey、SecretKey、Bucket等）
- description: 配置说明
- isActive: 是否启用
- ownerId: 所属用户ID
- createdAt, updatedAt: 时间戳
```

#### 3. projects - 项目表
```sql
字段说明：
- id: UUID主键
- name: 项目名称
- description: 项目描述
- gitUrl: Git仓库地址
- gitlabProjectId: GitLab项目ID（可选）
- gitToken: Git访问令牌
- packageManager: 包管理器（npm/yarn/pnpm）
- buildCommand: 构建命令
- distPath: 构建产物目录
- ossConfigId: 关联的OSS配置ID
- ownerId: 所属用户ID
- isActive: 是否激活
- createdAt, updatedAt: 时间戳
```

#### 4. build_records - 构建记录表
```sql
字段说明：
- id: UUID主键
- branch: 构建分支
- commit: Commit哈希
- commitMessage: Commit信息
- status: 构建状态（pending/building/success/failed/cancelled）
- artifactPath: 构建产物路径
- errorMessage: 错误信息
- duration: 构建耗时（毫秒）
- projectId: 所属项目ID
- triggeredBy: 触发用户ID
- createdAt, startedAt, finishedAt, updatedAt: 时间戳
```

#### 5. build_logs - 构建日志表
```sql
字段说明：
- id: UUID主键
- buildRecordId: 构建记录ID
- message: 日志内容
- createdAt: 创建时间
```

#### 6. deploy_records - 发布记录表
```sql
字段说明：
- id: UUID主键
- status: 发布状态（pending/deploying/success/failed）
- cdnUrl: CDN访问地址
- errorMessage: 错误信息
- filesCount: 文件数量
- totalSize: 总大小（字节）
- buildRecordId: 关联的构建记录ID
- deployedBy: 发布用户ID
- createdAt, finishedAt, updatedAt: 时间戳
```

### 数据库操作命令

```bash
# 连接数据库
docker exec -it vendor-postgres psql -U vendor -d vendor_engine

# 查看所有表
docker exec vendor-postgres psql -U vendor -d vendor_engine -c "\d"

# 查看用户表结构
docker exec vendor-postgres psql -U vendor -d vendor_engine -c "\d users"

# 查看所有用户
docker exec vendor-postgres psql -U vendor -d vendor_engine -c "SELECT id, username, email, role FROM users;"

# 查看所有OSS配置
docker exec vendor-postgres psql -U vendor -d vendor_engine -c "SELECT id, name, provider, \"isActive\" FROM oss_configs;"

# 备份数据库
docker exec vendor-postgres pg_dump -U vendor vendor_engine > backup-$(date +%Y%m%d).sql

# 恢复数据库
cat backup-20231117.sql | docker exec -i vendor-postgres psql -U vendor -d vendor_engine
```

### 重置管理员密码

```bash
# 方法1：使用 bcrypt 生成新密码哈希
node -e "console.log(require('bcryptjs').hashSync('新密码', 10))"

# 方法2：直接使用预生成的 admin123 哈希
docker exec vendor-postgres psql -U vendor -d vendor_engine -c \
  "UPDATE users SET password = '\$2a\$10\$CPusMHtjZDuNbkQ4TUXwIuIm90c2F6TNpJ76hgp/zkmIszgEF9unW' WHERE username='admin';"
```

## ⚙️ 环境配置

### 后端环境变量 (backend/.env)

```bash
# 服务器配置
PORT=4000
NODE_ENV=development

# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=vendor
DB_PASSWORD=vendor123
DB_DATABASE=vendor_engine

# Redis 配置
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT 配置
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# 构建配置
BUILD_BASE_DIR=/tmp/vendor-engine
BUILD_TIMEOUT=600000

# Docker 配置
# macOS
DOCKER_SOCKET_PATH=/Users/apple/.docker/run/docker.sock
# Linux
# DOCKER_SOCKET_PATH=/var/run/docker.sock
```

### 前端 API 配置

前端默认连接 `http://localhost:4000`，如需修改：

**方式1：修改代码** (`frontend/src/services/api.ts`)
```typescript
const API_BASE_URL = 'http://your-backend-url:4000';
```

**方式2：环境变量** (`frontend/.env.local`)
```bash
VITE_API_URL=http://your-backend-url:4000
```

## 📖 使用指南

### 1. 配置 OSS

登录后，进入"OSS配置"页面：

1. 点击"新建OSS配置"
2. 填写配置信息：

**七牛云示例：**
```
配置名称：生产环境-七牛云
云服务商：七牛云
Access Key：你的AccessKey
Secret Key：你的SecretKey
Bucket：your-bucket-name
Domain：https://cdn.example.com
状态：启用
```

**阿里云 OSS 示例：**
```
配置名称：生产环境-阿里云
云服务商：阿里云
Access Key ID：你的AccessKeyId
Access Key Secret：你的AccessKeySecret
Bucket：your-bucket-name
Region：oss-cn-hangzhou
状态：启用
```

### 2. 创建项目

1. 进入"项目管理"页面
2. 点击"新建项目"
3. 填写项目信息：

```
项目名称：my-frontend-app
项目描述：我的前端项目
Git地址：https://github.com/username/repo.git
Git Token：ghp_xxxxxxxxxxxx（GitHub Personal Access Token）
包管理器：npm
构建命令：npm run build
构建产物目录：dist
OSS配置：选择已创建的OSS配置
```

**获取 GitHub Token：**
- 访问 https://github.com/settings/tokens
- 点击 "Generate new token (classic)"
- 选择 `repo` 权限
- 生成并复制 token

### 3. 执行构建

1. 在项目列表找到你的项目
2. 点击"构建"按钮
3. 选择要构建的分支（main/master/develop等）
4. 点击"开始构建"
5. 实时查看构建日志
6. 等待构建完成

### 4. 发布到 OSS

1. 进入"构建记录"页面
2. 找到状态为"成功"的构建记录
3. 点击"发布"按钮
4. 系统自动将构建产物上传到配置的 OSS
5. 发布成功后获得 CDN 访问地址

### 5. 版本回滚

1. 进入"发布记录"页面
2. 找到要回滚的历史版本
3. 点击"回滚"按钮
4. 系统重新部署该版本到 OSS

## 📝 常用命令

### Docker 服务管理

```bash
# 启动所有服务
docker-compose up -d

# 停止所有服务
docker-compose down

# 重启服务
docker-compose restart

# 查看服务状态
docker-compose ps

# 查看服务日志
docker-compose logs -f postgres
docker-compose logs -f redis

# 停止并删除所有数据（危险！）
docker-compose down -v
```

### 后端开发命令

```bash
cd backend

# 开发模式（自动重启）
npm run dev

# 生产构建
npm run build

# 生产运行
npm start

# 类型检查
npx tsc --noEmit

# 清理缓存
rm -rf .ts-node node_modules/.cache
```

### 前端开发命令

```bash
cd frontend

# 开发模式
npm run dev

# 生产构建
npm run build

# 预览构建结果
npm run preview

# 代码检查
npm run lint
```

### 日志查看

```bash
cd backend

# 查看今天的应用日志（最后50行）
tail -50 logs/app-$(date +%Y-%m-%d).log

# 实时监控日志
tail -f logs/app-$(date +%Y-%m-%d).log

# 查看错误日志
tail -50 logs/error-$(date +%Y-%m-%d).log

# 搜索发布相关日志
grep "发布" logs/app-$(date +%Y-%m-%d).log

# 搜索错误
grep "ERROR" logs/combined-$(date +%Y-%m-%d).log
```

详细日志说明请查看 `backend/LOGS.md`

## 🔧 故障排查

### 1. 后端无法启动

**问题：数据库连接失败**

```bash
# 检查 PostgreSQL 是否运行
docker ps | grep vendor-postgres

# 如果未运行，启动它
docker-compose up -d postgres

# 测试连接
docker exec vendor-postgres psql -U vendor -d vendor_engine -c "SELECT 1;"

# 查看数据库日志
docker logs vendor-postgres
```

**问题：端口 4000 被占用**

```bash
# 查找占用进程
lsof -ti:4000

# 杀死进程
lsof -ti:4000 | xargs kill -9

# 或者修改 backend/.env 中的 PORT
```

**问题：Redis 连接失败**

```bash
# 检查 Redis 是否运行
docker ps | grep vendor-redis

# 测试连接
docker exec vendor-redis redis-cli ping

# 重启 Redis
docker-compose restart redis
```

### 2. 前端无法连接后端

```bash
# 检查后端是否运行
curl http://localhost:4000/health

# 检查后端日志
cd backend && tail -f logs/app-$(date +%Y-%m-%d).log

# 检查前端 API 配置
# frontend/src/services/api.ts
```

### 3. 构建任务失败

```bash
# 查看构建错误日志
tail -50 backend/logs/error-$(date +%Y-%m-%d).log

# 检查 Docker 是否运行
docker ps

# 检查构建目录权限
ls -la /tmp/vendor-engine

# 手动清理构建缓存
rm -rf /tmp/vendor-engine/builds/*
rm -rf /tmp/vendor-engine/cache/*
```

### 4. OSS 发布失败

```bash
# 查看发布错误
tail -100 backend/logs/error-$(date +%Y-%m-dd).log | grep "发布"

# 检查 OSS 配置是否正确
docker exec vendor-postgres psql -U vendor -d vendor_engine -c \
  "SELECT id, name, provider, config FROM oss_configs WHERE \"isActive\" = true;"

# 验证构建产物是否存在
ls -la /tmp/vendor-engine/builds/build-<build-id>/
```

### 5. 管理员无法登录

```bash
# 重置管理员密码为 admin123
docker exec vendor-postgres psql -U vendor -d vendor_engine -c \
  "UPDATE users SET password = '\$2a\$10\$CPusMHtjZDuNbkQ4TUXwIuIm90c2F6TNpJ76hgp/zkmIszgEF9unW' WHERE username='admin';"

# 验证用户存在
docker exec vendor-postgres psql -U vendor -d vendor_engine -c \
  "SELECT username, email, role FROM users WHERE username='admin';"
```

### 6. Docker 构建问题

**macOS 用户：**

```bash
# 检查 Docker socket 路径
ls -la ~/.docker/run/docker.sock

# 如果不存在，检查 Docker Desktop 是否运行
docker ps

# 验证 backend/.env 中的 DOCKER_SOCKET_PATH 配置
```

**Linux 用户：**

```bash
# 检查 Docker socket 权限
ls -la /var/run/docker.sock

# 添加当前用户到 docker 组
sudo usermod -aG docker $USER

# 重新登录生效
```

### 7. 清理和重置

```bash
# 停止所有服务
docker-compose down

# 清理所有数据（危险！会删除所有数据库数据）
docker-compose down -v
rm -rf data/

# 清理构建缓存
rm -rf /tmp/vendor-engine

# 清理后端缓存
cd backend
rm -rf node_modules .ts-node logs/*.log

# 清理前端缓存
cd frontend
rm -rf node_modules dist

# 重新安装
npm install

# 重新启动
docker-compose up -d
cd backend && npm run dev
cd frontend && npm run dev
```

## 🎯 项目结构

```
vendor-engine/
├── backend/                    # 后端项目
│   ├── src/
│   │   ├── config/            # 配置文件
│   │   │   └── database.ts    # 数据库配置
│   │   ├── controllers/       # 控制器
│   │   │   ├── auth.controller.ts
│   │   │   ├── project.controller.ts
│   │   │   ├── build.controller.ts
│   │   │   ├── deploy.controller.ts
│   │   │   └── oss-config.controller.ts
│   │   ├── entities/          # 数据库实体
│   │   │   ├── user.entity.ts
│   │   │   ├── project.entity.ts
│   │   │   ├── build-record.entity.ts
│   │   │   ├── build-log.entity.ts
│   │   │   ├── deploy-record.entity.ts
│   │   │   └── oss-config.entity.ts
│   │   ├── services/          # 业务服务
│   │   │   ├── docker-build.service.ts  # Docker 构建
│   │   │   ├── oss.service.ts           # OSS 上传
│   │   │   ├── gitlab.service.ts        # GitLab 集成
│   │   │   └── websocket.service.ts     # WebSocket
│   │   ├── middlewares/       # 中间件
│   │   │   └── auth.middleware.ts
│   │   ├── routes/            # 路由
│   │   │   └── index.ts
│   │   ├── utils/             # 工具函数
│   │   │   └── logger.ts      # 日志管理
│   │   └── index.ts           # 入口文件
│   ├── logs/                  # 日志目录
│   │   ├── app-2025-11-17.log
│   │   ├── error-2025-11-17.log
│   │   └── combined-2025-11-17.log
│   ├── .env                   # 环境变量
│   ├── .env.example           # 环境变量示例
│   ├── package.json
│   ├── tsconfig.json
│   └── LOGS.md                # 日志使用文档
│
├── frontend/                  # 前端项目
│   ├── src/
│   │   ├── pages/            # 页面组件
│   │   │   ├── LoginPage.tsx
│   │   │   ├── ProjectListPage.tsx
│   │   │   ├── BuildListPage.tsx
│   │   │   └── OSSConfigPage.tsx
│   │   ├── components/       # 通用组件
│   │   │   ├── MainLayout.tsx
│   │   │   ├── BuildModal.tsx
│   │   │   └── BuildLogModal.tsx
│   │   ├── services/         # API 服务
│   │   │   └── api.ts
│   │   └── App.tsx           # 根组件
│   ├── package.json
│   └── vite.config.ts
│
├── data/                      # Docker 数据卷
│   ├── postgres/              # PostgreSQL 数据
│   └── redis/                 # Redis 数据
│
├── docker-compose.yml         # Docker 编排配置
├── .gitignore
└── README.md                  # 本文档
```

## 📚 API 文档

### 认证接口

```bash
# 用户注册
POST /api/auth/register
Content-Type: application/json

{
  "username": "admin",
  "email": "admin@example.com",
  "password": "admin123",
  "role": "admin"
}

# 用户登录
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}

# 获取当前用户信息
GET /api/auth/me
Authorization: Bearer <token>
```

### OSS 配置接口

```bash
# 获取OSS配置列表
GET /api/oss-configs
Authorization: Bearer <token>

# 创建OSS配置
POST /api/oss-configs
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "生产环境-七牛云",
  "provider": "qiniu",
  "config": {
    "accessKey": "xxx",
    "secretKey": "xxx",
    "bucket": "my-bucket",
    "domain": "https://cdn.example.com"
  },
  "description": "生产环境使用",
  "isActive": true
}

# 更新OSS配置
PUT /api/oss-configs/:id
Authorization: Bearer <token>

# 删除OSS配置
DELETE /api/oss-configs/:id
Authorization: Bearer <token>
```

### 项目接口

```bash
# 获取项目列表
GET /api/projects
Authorization: Bearer <token>

# 创建项目
POST /api/projects
Authorization: Bearer <token>

# 获取项目分支列表
GET /api/projects/:id/branches
Authorization: Bearer <token>
```

### 构建接口

```bash
# 获取构建列表
GET /api/builds
Authorization: Bearer <token>

# 创建构建任务
POST /api/builds
Authorization: Bearer <token>

# 获取构建日志
GET /api/builds/:id/logs
Authorization: Bearer <token>
```

### 发布接口

```bash
# 获取发布列表
GET /api/deploys
Authorization: Bearer <token>

# 创建发布任务
POST /api/deploys
Authorization: Bearer <token>

# 回滚版本
POST /api/deploys/:id/rollback
Authorization: Bearer <token>
```

## 🌐 生产部署

### 使用 PM2 管理进程

```bash
# 安装 PM2
npm install -g pm2

# 构建项目
cd backend && npm run build
cd frontend && npm run build

# 启动后端
pm2 start backend/dist/index.js --name vendor-backend

# 启动前端（使用 serve）
npm install -g serve
pm2 start serve --name vendor-frontend -- -s frontend/build -p 3000

# 查看状态
pm2 status

# 查看日志
pm2 logs

# 设置开机自启
pm2 startup
pm2 save
```

### Nginx 反向代理配置

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # 后端 API
    location /api {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket
    location /socket.io {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📞 支持

如有问题或建议，请提交 Issue。
