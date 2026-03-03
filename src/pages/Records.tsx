import React, { useEffect, useState } from 'react';
import { 
  Table, Button, Card, Modal, Form, Input, Select, 
  Upload, message, Typography, Tag, Space, Image 
} from 'antd';
import { PlusOutlined, UploadOutlined, SearchOutlined } from '@ant-design/icons';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

const { Title } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const Records: React.FC = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const { user } = useAuth();

  // Search/Filter state could be added here

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const response = await api.get('/records');
      setRecords(response.data);
    } catch (error) {
      message.error('获取记录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (values: any) => {
    setSubmitting(true);
    const formData = new FormData();
    formData.append('project_name', values.project_name);
    formData.append('ai_tool_type', values.ai_tool_type);
    if (values.description) {
      formData.append('description', values.description);
    }
    if (values.screenshot && values.screenshot.fileList.length > 0) {
      formData.append('screenshot', values.screenshot.fileList[0].originFileObj);
    }

    try {
      await api.post('/records', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      message.success('记录创建成功');
      setIsModalVisible(false);
      form.resetFields();
      fetchRecords();
    } catch (error) {
      message.error('创建记录失败');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: '项目名称',
      dataIndex: 'project_name',
      key: 'project_name',
      render: (text: string) => <span style={{ fontWeight: 500 }}>{text}</span>,
    },
    {
      title: 'AI工具类型',
      dataIndex: 'ai_tool_type',
      key: 'ai_tool_type',
      render: (text: string) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: '使用描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '用户',
      dataIndex: 'username',
      key: 'username',
    },
    {
      title: '截图',
      dataIndex: 'screenshot_path',
      key: 'screenshot_path',
      render: (text: string) => text ? (
        <Image 
          width={50} 
          src={text} 
          alt="截图" 
          preview={{ src: text }}
        />
      ) : <span style={{ color: '#ccc' }}>无截图</span>,
    },
    {
      title: '使用时间',
      dataIndex: 'used_at',
      key: 'used_at',
      render: (text: string) => new Date(text).toLocaleString(),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>AI 使用记录</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalVisible(true)}>
          新建记录
        </Button>
      </div>

      <Card bordered={false}>
        <Table
          columns={columns}
          dataSource={records}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title="新建AI使用记录"
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreate}
        >
          <Form.Item
            name="project_name"
            label="项目名称"
            rules={[{ required: true, message: '请输入项目名称' }]}
          >
            <Input placeholder="例如：电商App设计" />
          </Form.Item>

          <Form.Item
            name="ai_tool_type"
            label="AI工具类型"
            rules={[{ required: true, message: '请选择AI工具类型' }]}
          >
            <Select placeholder="请选择">
              <Option value="Midjourney">Midjourney (图像生成)</Option>
              <Option value="Stable Diffusion">Stable Diffusion (图像生成)</Option>
              <Option value="ChatGPT">ChatGPT (文案/逻辑)</Option>
              <Option value="Copilot">Github Copilot (代码)</Option>
              <Option value="Other">其他</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="description"
            label="使用描述"
          >
            <TextArea rows={4} placeholder="描述具体使用了AI做什么..." />
          </Form.Item>

          <Form.Item
            name="screenshot"
            label="使用截图"
          >
            <Upload 
              listType="picture" 
              beforeUpload={() => false} 
              maxCount={1}
            >
              <Button icon={<UploadOutlined />}>点击上传</Button>
            </Upload>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                提交
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Records;
