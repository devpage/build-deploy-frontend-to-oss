import { useState, useEffect } from 'react';
import { Modal, Select, Button, message } from 'antd';
import api from '../services/api';

interface BuildModalProps {
  open: boolean;
  project: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function BuildModal({ open, project, onClose, onSuccess }: BuildModalProps) {
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && project) {
      fetchBranches();
    }
  }, [open, project]);

  const fetchBranches = async () => {
    setLoading(true);
    try {
      const data = await api.getProjectBranches(project.id);
      setBranches(data);
      if (data.length > 0) {
        setSelectedBranch(data[0].name);
      }
    } catch (error: any) {
      message.error('获取分支列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedBranch) {
      message.warning('请选择分支');
      return;
    }

    setSubmitting(true);
    try {
      await api.createBuild({
        projectId: project.id,
        branch: selectedBranch,
      });
      onSuccess();
    } catch (error: any) {
      message.error('创建构建任务失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={`构建项目: ${project?.name}`}
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="cancel" onClick={onClose}>
          取消
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={submitting}
          onClick={handleSubmit}
        >
          开始构建
        </Button>,
      ]}
    >
      <div style={{ marginBottom: 16 }}>
        <div style={{ marginBottom: 8 }}>选择分支:</div>
        <Select
          style={{ width: '100%' }}
          value={selectedBranch}
          onChange={setSelectedBranch}
          loading={loading}
          options={branches.map((branch: any) => ({
            label: branch.name,
            value: branch.name,
          }))}
        />
      </div>
    </Modal>
  );
}
