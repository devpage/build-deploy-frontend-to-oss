import { useState, useEffect } from 'react';
import { Table, Tag, Button, Space, Modal, Typography, message, Popconfirm } from 'antd';
import { EyeOutlined, CloudUploadOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import BuildLogModal from '../components/BuildLogModal';

const { Paragraph } = Typography;

const statusColors: Record<string, string> = {
  pending: 'default',
  running: 'processing',
  success: 'success',
  failed: 'error',
  cancelled: 'warning',
};

const statusText: Record<string, string> = {
  pending: '等待中',
  running: '构建中',
  success: '成功',
  failed: '失败',
  cancelled: '已取消',
};

export default function BuildListPage() {
  const [builds, setBuilds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [selectedBuild, setSelectedBuild] = useState<any>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  useEffect(() => {
    fetchBuilds();
    const interval = setInterval(fetchBuilds, 5000); // 每5秒刷新
    return () => clearInterval(interval);
  }, []);

  const fetchBuilds = async () => {
    setLoading(true);
    try {
      const data = await api.getBuilds();
      setBuilds(data);
    } catch (error: any) {
      message.error('获取构建列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewLogs = (build: any) => {
    setSelectedBuild(build);
    setLogModalOpen(true);
  };

  const handleDeploy = async (build: any) => {
    try {
      await api.createDeploy({ buildRecordId: build.id });
      message.success('发布任务已创建');
      fetchBuilds();
    } catch (error: any) {
      message.error(error.error || '创建发布任务失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteBuild(id);
      message.success('构建记录已删除');
      fetchBuilds();
    } catch (error: any) {
      message.error(error.error || '删除构建记录失败');
    }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的构建记录');
      return;
    }

    try {
      await Promise.all(selectedRowKeys.map(id => api.deleteBuild(id as string)));
      message.success(`成功删除 ${selectedRowKeys.length} 条构建记录`);
      setSelectedRowKeys([]);
      fetchBuilds();
    } catch (error: any) {
      message.error(error.error || '批量删除失败');
    }
  };

  const columns = [
    {
      title: '项目',
      dataIndex: ['project', 'name'],
      key: 'project',
    },
    {
      title: '分支',
      dataIndex: 'branch',
      key: 'branch',
      render: (branch: string) => <Tag color="blue">{branch}</Tag>,
    },
    {
      title: 'Commit',
      dataIndex: 'commit',
      key: 'commit',
      render: (commit: string) => (
        <Paragraph copyable ellipsis style={{ margin: 0, maxWidth: 120 }}>
          {commit?.substring(0, 8)}
        </Paragraph>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={statusColors[status]}>{statusText[status]}</Tag>
      ),
    },
    {
      title: '耗时',
      dataIndex: 'duration',
      key: 'duration',
      render: (duration: number) => duration ? `${duration}秒` : '-',
    },
    {
      title: '触发人',
      dataIndex: ['triggeredByUser', 'username'],
      key: 'triggeredBy',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewLogs(record)}
          >
            查看日志
          </Button>
          {record.status === 'success' && (
            <Button
              size="small"
              type="primary"
              icon={<CloudUploadOutlined />}
              onClick={() => handleDeploy(record)}
            >
              发布
            </Button>
          )}
          {record.status !== 'running' && (
            <Popconfirm
              title="确定要删除这条构建记录吗？"
              description="删除后将无法恢复，构建产物也会被删除"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button
                size="small"
                danger
                icon={<DeleteOutlined />}
              >
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Popconfirm
          title="批量删除构建记录"
          description={`确定要删除选中的 ${selectedRowKeys.length} 条构建记录吗？删除后将无法恢复。`}
          onConfirm={handleBatchDelete}
          disabled={selectedRowKeys.length === 0}
          okText="确定"
          cancelText="取消"
        >
          <Button
            danger
            disabled={selectedRowKeys.length === 0}
            icon={<DeleteOutlined />}
          >
            批量删除 {selectedRowKeys.length > 0 && `(${selectedRowKeys.length})`}
          </Button>
        </Popconfirm>
      </div>

      <Table
        columns={columns}
        dataSource={builds}
        rowKey="id"
        loading={loading}
        rowSelection={{
          selectedRowKeys,
          onChange: (keys) => setSelectedRowKeys(keys),
          getCheckboxProps: (record: any) => ({
            disabled: record.status === 'running',
          }),
        }}
      />

      {selectedBuild && (
        <BuildLogModal
          open={logModalOpen}
          buildId={selectedBuild.id}
          onClose={() => setLogModalOpen(false)}
        />
      )}
    </div>
  );
}
