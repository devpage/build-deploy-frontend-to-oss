import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import { AppDataSource } from './config/database';
import { logger } from './utils/logger';
import routes from './routes';
import { errorHandler } from './middlewares/error-handler';
import { WebSocketService } from './services/websocket.service';

// 加载环境变量
dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API 路由
app.use('/api', routes);

// 错误处理
app.use(errorHandler);

// 初始化 WebSocket
WebSocketService.initialize(io);

// 启动服务器
const PORT = process.env.PORT || 4000;

async function bootstrap() {
  try {
    // 连接数据库
    await AppDataSource.initialize();
    logger.info('✅ 数据库连接成功');

    // 启动服务器
    httpServer.listen(PORT, () => {
      logger.info(`🚀 服务器运行在 http://localhost:${PORT}`);
      logger.info(`📡 WebSocket 服务已启动`);
    });
  } catch (error) {
    logger.error('❌ 服务器启动失败:', error);
    process.exit(1);
  }
}

bootstrap();
