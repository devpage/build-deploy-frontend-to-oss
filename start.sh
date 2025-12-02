#!/bin/bash

echo "=========================================="
echo "  Vendor Engine - 快速启动脚本"
echo "=========================================="
echo ""

# 检查 Docker 是否运行
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker 未运行，请先启动 Docker Desktop"
    exit 1
fi

echo "✅ Docker 运行正常"
echo ""

# 1. 启动基础设施
echo "📦 启动基础设施 (GitLab, PostgreSQL, Redis)..."
docker-compose up -d

echo ""
echo "⏳ 等待服务启动..."
sleep 10

# 2. 检查后端依赖
if [ ! -d "backend/node_modules" ]; then
    echo "📦 安装后端依赖..."
    cd backend && npm install && cd ..
fi

# 3. 检查前端依赖
if [ ! -d "frontend/node_modules" ]; then
    echo "📦 安装前端依赖..."
    cd frontend && npm install && cd ..
fi

# 4. 初始化构建系统
echo "🔧 初始化构建系统..."
mkdir -p /tmp/vendor-engine/{builds,cache/{npm,yarn,pnpm-store},config}

# 5. 创建配置文件
cat > /tmp/vendor-engine/config/.npmrc << EOF
registry=https://registry.npmmirror.com
cache=/cache/npm
EOF

cat > /tmp/vendor-engine/config/.yarnrc << EOF
registry "https://registry.npmmirror.com"
cache-folder "/cache/yarn"
EOF

cat > /tmp/vendor-engine/config/.pnpmrc << EOF
registry=https://registry.npmmirror.com
store-dir=/cache/pnpm-store
EOF

echo ""
echo "=========================================="
echo "  ✅ 初始化完成！"
echo "=========================================="
echo ""
echo "后端服务启动命令 (新终端窗口):"
echo "  cd backend && npm run dev"
echo ""
echo "前端服务启动命令 (新终端窗口):"
echo "  cd frontend && npm run dev"
echo ""
echo "访问地址:"
echo "  前端: http://localhost:3000"
echo "  后端: http://localhost:4000"
echo "  GitLab: http://localhost:8080"
echo ""
echo "注意: GitLab 首次启动需要 5-10 分钟"
echo "=========================================="
