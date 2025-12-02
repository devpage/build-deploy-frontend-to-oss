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
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../services/api';

const { TextArea } = Input;

export default function OSSConfigPage() {
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<any>(null);
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [form] = Form.useForm();

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      const data = await api.getOSSConfigs();
      setConfigs(data);
    } catch (error: any) {
      message.error('获取OSS配置失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingConfig(null);
    form.resetFields();
    setSelectedProvider('');
    // 设置默认值
    form.setFieldsValue({
      isActive: true,
    });
    setModalOpen(true);
  };

  const handleEdit = (config: any) => {
    setEditingConfig(config);
    setSelectedProvider(config.provider);
    form.setFieldsValue(config);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteOSSConfig(id);
      message.success('删除成功');
      fetchConfigs();
    } catch (error: any) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      if (editingConfig) {
        await api.updateOSSConfig(editingConfig.id, values);
        message.success('更新成功');
      } else {
        await api.createOSSConfig(values);
        message.success('创建成功');
      }
      setModalOpen(false);
      fetchConfigs();
    } catch (error: any) {
      const errorMsg = error.error || (editingConfig ? '更新失败' : '创建失败');
      message.error(errorMsg);
      console.error('提交失败:', error);
    }
  };

  const renderConfigFields = () => {
    const provider = selectedProvider;

    if (provider === 'qiniu') {
      return (
        <>
          <Form.Item
            label="Access Key"
            name={['config', 'accessKey']}
            rules={[{ required: true, message: '请输入Access Key' }]}
          >
            <Input placeholder="七牛云 Access Key" />
          </Form.Item>
          <Form.Item
            label="Secret Key"
            name={['config', 'secretKey']}
            rules={[{ required: true, message: '请输入Secret Key' }]}
          >
            <Input.Password placeholder="七牛云 Secret Key" />
          </Form.Item>
          <Form.Item
            label="Bucket"
            name={['config', 'bucket']}
            rules={[{ required: true, message: '请输入Bucket名称' }]}
          >
            <Input placeholder="存储空间名称" />
          </Form.Item>
          <Form.Item
            label="Domain"
            name={['config', 'domain']}
            rules={[{ required: true, message: '请输入访问域名' }]}
          >
            <Input placeholder="https://cdn.example.com" />
          </Form.Item>
        </>
      );
    } else if (provider === 'aliyun') {
      return (
        <>
          <Form.Item
            label="Access Key ID"
            name={['config', 'accessKeyId']}
            rules={[{ required: true, message: '请输入Access Key ID' }]}
          >
            <Input placeholder="阿里云 Access Key ID" />
          </Form.Item>
          <Form.Item
            label="Access Key Secret"
            name={['config', 'accessKeySecret']}
            rules={[{ required: true, message: '请输入Access Key Secret' }]}
          >
            <Input.Password placeholder="阿里云 Access Key Secret" />
          </Form.Item>
          <Form.Item
            label="Bucket"
            name={['config', 'bucket']}
            rules={[{ required: true, message: '请输入Bucket名称' }]}
          >
            <Input placeholder="存储空间名称" />
          </Form.Item>
          <Form.Item
            label="Region"
            name={['config', 'region']}
            rules={[{ required: true, message: '请输入Region' }]}
          >
            <Input placeholder="oss-cn-hangzhou" />
          </Form.Item>
        </>
      );
    } else if (provider === 'tencent') {
      return (
        <>
          <Form.Item
            label="Secret ID"
            name={['config', 'secretId']}
            rules={[{ required: true, message: '请输入Secret ID' }]}
          >
            <Input placeholder="腾讯云 Secret ID" />
          </Form.Item>
          <Form.Item
            label="Secret Key"
            name={['config', 'secretKey']}
            rules={[{ required: true, message: '请输入Secret Key' }]}
          >
            <Input.Password placeholder="腾讯云 Secret Key" />
          </Form.Item>
          <Form.Item
            label="Bucket"
            name={['config', 'bucket']}
            rules={[{ required: true, message: '请输入Bucket名称' }]}
          >
            <Input placeholder="mybucket-1250000000" />
          </Form.Item>
          <Form.Item
            label="Region"
            name={['config', 'region']}
            rules={[{ required: true, message: '请输入Region' }]}
          >
            <Input placeholder="ap-guangzhou" />
          </Form.Item>
          <Form.Item label="App ID" name={['config', 'appId']}>
            <Input placeholder="应用ID" />
          </Form.Item>
        </>
      );
    }

    return null;
  };

  const columns = [
    {
      title: '配置名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
    },
    {
      title: '云服务商',
      dataIndex: 'provider',
      key: 'provider',
      width: 120,
      render: (provider: string) => {
        const colorMap: Record<string, string> = {
          qiniu: 'blue',
          aliyun: 'orange',
          tencent: 'green',
        };
        const nameMap: Record<string, string> = {
          qiniu: '七牛云',
          aliyun: '阿里云',
          tencent: '腾讯云',
        };
        return <Tag color={colorMap[provider]}>{nameMap[provider]}</Tag>;
      },
    },
    {
      title: 'Bucket',
      dataIndex: ['config', 'bucket'],
      key: 'bucket',
      width: 180,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 80,
      render: (isActive: boolean) =>
        isActive ? <Tag color="success">启用</Tag> : <Tag>禁用</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      fixed: 'right' as const,
      render: (_: any, record: any) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            size="small"
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个OSS配置吗?"
            description="删除后，使用此配置的项目将无法发布"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button danger icon={<DeleteOutlined />} size="small">
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建OSS配置
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={configs}
        rowKey="id"
        loading={loading}
        scroll={{ x: 1000 }}
      />

      <Modal
        title={editingConfig ? '编辑OSS配置' : '新建OSS配置'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        width={600}
      >
        <Form
          form={form}
          onFinish={handleSubmit}
          layout="vertical"
          onValuesChange={(changedValues) => {
            // 当provider变化时，清空config字段并更新状态
            if (changedValues.provider) {
              setSelectedProvider(changedValues.provider);
              form.setFieldsValue({ config: {} });
            }
          }}
        >
          <Form.Item
            label="配置名称"
            name="name"
            rules={[{ required: true, message: '请输入配置名称' }]}
          >
            <Input placeholder="生产环境-七牛云" />
          </Form.Item>

          <Form.Item
            label="云服务商"
            name="provider"
            rules={[{ required: true, message: '请选择云服务商' }]}
          >
            <Select placeholder="选择云服务商">
              <Select.Option value="qiniu">七牛云</Select.Option>
              <Select.Option value="aliyun">阿里云</Select.Option>
              <Select.Option value="tencent">腾讯云</Select.Option>
            </Select>
          </Form.Item>

          {renderConfigFields()}

          <Form.Item label="描述" name="description">
            <TextArea rows={3} placeholder="配置说明..." />
          </Form.Item>

          <Form.Item label="状态" name="isActive" initialValue={true}>
            <Select>
              <Select.Option value={true}>启用</Select.Option>
              <Select.Option value={false}>禁用</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
