import { useState, useEffect, useRef } from 'react';
import { Modal, Typography } from 'antd';
import { io, Socket } from 'socket.io-client';
import api from '../services/api';

const { Paragraph } = Typography;

interface BuildLogModalProps {
  open: boolean;
  buildId: string;
  onClose: () => void;
}

export default function BuildLogModal({ open, buildId, onClose }: BuildLogModalProps) {
  const [logs, setLogs] = useState<string[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && buildId) {
      // 获取历史日志
      fetchLogs();

      // 连接 WebSocket
      const socket = io('http://localhost:4000');
      socketRef.current = socket;

      socket.on('connect', () => {
        socket.emit('subscribe:build', buildId);
      });

      socket.on('build:log', (data: any) => {
        setLogs((prev) => [...prev, data.content]);
      });

      return () => {
        socket.emit('unsubscribe:build', buildId);
        socket.disconnect();
      };
    }
  }, [open, buildId]);

  useEffect(() => {
    // 自动滚动到底部
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const fetchLogs = async () => {
    try {
      const data = await api.getBuildLogs(buildId);
      setLogs(data.map((log: any) => log.content));
    } catch (error) {
      console.error('获取日志失败:', error);
    }
  };

  return (
    <Modal
      title="构建日志"
      open={open}
      onCancel={onClose}
      footer={null}
      width={800}
    >
      <div
        ref={logContainerRef}
        style={{
          background: '#1e1e1e',
          color: '#d4d4d4',
          padding: 16,
          borderRadius: 4,
          fontFamily: 'monospace',
          fontSize: 12,
          maxHeight: 600,
          overflowY: 'auto',
        }}
      >
        {logs.map((log, index) => (
          <div key={index} style={{ marginBottom: 4 }}>
            {log}
          </div>
        ))}
        {logs.length === 0 && (
          <div style={{ color: '#888' }}>暂无日志...</div>
        )}
      </div>
    </Modal>
  );
}
