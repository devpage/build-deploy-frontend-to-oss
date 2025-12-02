import { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Select,
  message,
  Popconfirm,
  Tag,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, BranchesOutlined, CopyOutlined } from '@ant-design/icons';
import api from '../services/api';
import BuildModal from '../components/BuildModal';

const { TextArea } = Input;

export default function ProjectListPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [buildModalOpen, setBuildModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [ossConfigs, setOssConfigs] = useState([]);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchProjects();
    fetchOSSConfigs();
  }, []);

  const fetchOSSConfigs = async () => {
    try {
      const data = await api.getOSSConfigs();
      setOssConfigs(data);
    } catch (error: any) {
      message.error('获取OSS配置失败');
    }
  };

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const data = await api.getProjects();
      setProjects(data);
    } catch (error: any) {
      message.error('获取项目列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingProject(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (project: any) => {
    setEditingProject(project);
    form.setFieldsValue(project);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteProject(id);
      message.success('删除成功');
      fetchProjects();
    } catch (error: any) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      if (editingProject) {
        await api.updateProject(editingProject.id, values);
        message.success('更新成功');
      } else {
        await api.createProject(values);
        message.success('创建成功');
      }
      setModalOpen(false);
      fetchProjects();
    } catch (error: any) {
      message.error(editingProject ? '更新失败' : '创建失败');
    }
  };

  const handleBuild = (project: any) => {
    setSelectedProject(project);
    setBuildModalOpen(true);
  };

  const handleCopy = (project: any) => {
    setEditingProject(null);
    // 复制项目数据，但修改名称以示区分
    const copiedData = {
      ...project,
      name: `${project.name} - 副本`,
      id: undefined, // 移除 id，让后端生成新的
    };
    form.setFieldsValue(copiedData);
    setModalOpen(true);
  };

  const columns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      width: 200,
    },
    {
      title: 'Git 地址',
      dataIndex: 'gitUrl',
      key: 'gitUrl',
      ellipsis: true,
      width: 250,
    },
    {
      title: '包管理器',
      dataIndex: 'packageManager',
      key: 'packageManager',
      width: 100,
      render: (pm: string) => <Tag color="blue">{pm?.toUpperCase()}</Tag>,
    },
    {
      title: 'OSS',
      dataIndex: 'ossConfig',
      key: 'ossConfig',
      width: 100,
      render: (ossConfig: any) => ossConfig ? <Tag color="green">{ossConfig.name}</Tag> : <Tag>未配置</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 320,
      fixed: 'right' as const,
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="primary"
            icon={<BranchesOutlined />}
            onClick={() => handleBuild(record)}
            size="small"
          >
            构建
          </Button>
          <Button
            icon={<CopyOutlined />}
            onClick={() => handleCopy(record)}
            size="small"
          >
            复制
          </Button>
          <Button
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            size="small"
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个项目吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button danger icon={<DeleteOutlined />} size="small">删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建项目
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={projects}
        rowKey="id"
        loading={loading}
        scroll={{ x: 1200 }}
      />

      <Modal
        title={editingProject ? '编辑项目' : '新建项目'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        width={600}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item
            label="项目名称"
            name="name"
            rules={[{ required: true, message: '请输入项目名称' }]}
          >
            <Input placeholder="my-frontend-app" />
          </Form.Item>

          <Form.Item label="项目描述" name="description">
            <TextArea rows={3} placeholder="项目描述..." />
          </Form.Item>

          <Form.Item
            label="Git 地址"
            name="gitUrl"
            rules={[{ required: true, message: '请输入 Git 地址' }]}
            tooltip="支持 GitHub、GitLab 等 Git 托管平台"
          >
            <Input placeholder="https://github.com/username/repo.git" />
          </Form.Item>

          <Form.Item
            label="GitLab 项目 ID"
            name="gitlabProjectId"
            tooltip="仅使用 GitLab 时需要，用于获取分支信息。GitHub 不需要此字段"
          >
            <Input type="number" placeholder="留空表示使用 GitHub" />
          </Form.Item>

          <Form.Item
            label="Git Token"
            name="gitToken"
            tooltip="私有仓库必填。GitHub 使用 Personal Access Token，GitLab 使用 Access Token"
          >
            <Input.Password placeholder="ghp_xxxx 或 glpat-xxxx" />
          </Form.Item>

          <Form.Item label="包管理器" name="packageManager">
            <Select>
              <Select.Option value="npm">NPM</Select.Option>
              <Select.Option value="yarn">Yarn</Select.Option>
              <Select.Option value="pnpm">PNPM</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item label="构建命令" name="buildCommand">
            <Input placeholder="npm run build" />
          </Form.Item>

          <Form.Item label="构建产物目录" name="distPath">
            <Input placeholder="dist" />
          </Form.Item>

          <Form.Item
            label="OSS配置"
            name="ossConfigId"
            tooltip="选择发布目标OSS，若无可选项，请先在'OSS配置'页面创建">
            <Select placeholder="选择OSS配置" allowClear>
              {ossConfigs.map((config: any) => (
                <Select.Option key={config.id} value={config.id}>
                  {config.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {selectedProject && (
        <BuildModal
          open={buildModalOpen}
          project={selectedProject}
          onClose={() => setBuildModalOpen(false)}
          onSuccess={() => {
            setBuildModalOpen(false);
            message.success('构建任务已创建');
          }}
        />
      )}
    </div>
  );
}
