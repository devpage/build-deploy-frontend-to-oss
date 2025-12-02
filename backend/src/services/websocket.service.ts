import { Server as SocketIOServer, Socket } from 'socket.io';
import { logger } from '../utils/logger';

export class WebSocketService {
  private static io: SocketIOServer;
  private static connectedClients: Map<string, Socket> = new Map();

  static initialize(io: SocketIOServer) {
    this.io = io;

    io.on('connection', (socket: Socket) => {
      logger.info(`客户端已连接: ${socket.id}`);
      this.connectedClients.set(socket.id, socket);

      // 订阅构建日志
      socket.on('subscribe:build', (buildId: string) => {
        socket.join(`build:${buildId}`);
        logger.debug(`客户端 ${socket.id} 订阅构建 ${buildId}`);
      });

      // 取消订阅
      socket.on('unsubscribe:build', (buildId: string) => {
        socket.leave(`build:${buildId}`);
        logger.debug(`客户端 ${socket.id} 取消订阅构建 ${buildId}`);
      });

      socket.on('disconnect', () => {
        this.connectedClients.delete(socket.id);
        logger.info(`客户端已断开: ${socket.id}`);
      });
    });

    logger.info('✅ WebSocket 服务已初始化');
  }

  // 发送实时构建日志
  static emitBuildLog(buildId: string, log: string) {
    if (!this.io) return;

    this.io.to(`build:${buildId}`).emit('build:log', {
      buildId,
      timestamp: new Date().toISOString(),
      content: log,
    });
  }

  // 发送构建状态更新
  static emitBuildStatus(buildId: string, status: string, data?: any) {
    if (!this.io) return;

    this.io.to(`build:${buildId}`).emit('build:status', {
      buildId,
      status,
      timestamp: new Date().toISOString(),
      ...data,
    });
  }

  // 广播消息
  static broadcast(event: string, data: any) {
    if (!this.io) return;
    this.io.emit(event, data);
  }

  // 发送给特定用户
  static emitToUser(userId: string, event: string, data: any) {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(event, data);
  }
}
