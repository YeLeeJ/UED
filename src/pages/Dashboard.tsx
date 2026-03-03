import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, List, Progress, Typography, Spin } from 'antd';
import { AppstoreOutlined, ProjectOutlined, RocketOutlined, ClockCircleOutlined } from '@ant-design/icons';
import api from '../lib/api';

const { Title, Text } = Typography;

const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await api.get('/records/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 50 }}><Spin size="large" /></div>;
  }

  if (!stats) return null;

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>仪表板</Title>
      
      {/* Top Stats Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} hoverable>
            <Statistic 
              title="总使用次数" 
              value={stats.totalUsage} 
              prefix={<RocketOutlined style={{ color: '#1890ff' }} />} 
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} hoverable>
            <Statistic 
              title="活跃项目数" 
              value={stats.projectStats?.length || 0} 
              prefix={<ProjectOutlined style={{ color: '#52c41a' }} />} 
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} hoverable>
            <Statistic 
              title="AI工具类型" 
              value={stats.topTools?.length || 0} 
              prefix={<AppstoreOutlined style={{ color: '#faad14' }} />} 
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false} hoverable>
            <Statistic 
              title="近7天活跃" 
              value={stats.recentActivity?.reduce((acc: number, curr: any) => acc + curr.count, 0) || 0} 
              prefix={<ClockCircleOutlined style={{ color: '#f5222d' }} />} 
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        {/* Top Tools */}
        <Col xs={24} md={12}>
          <Card title="热门AI工具" bordered={false} style={{ height: '100%' }}>
            <List
              dataSource={stats.topTools}
              renderItem={(item: any) => (
                <List.Item>
                  <div style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text>{item.ai_tool_type}</Text>
                      <Text type="secondary">{item.count}次</Text>
                    </div>
                    <Progress 
                      percent={Math.round((item.count / stats.totalUsage) * 100)} 
                      size="small" 
                      status="active" 
                      strokeColor="#1890ff"
                    />
                  </div>
                </List.Item>
              )}
            />
          </Card>
        </Col>

        {/* Project Usage */}
        <Col xs={24} md={12}>
          <Card title="项目使用排行" bordered={false} style={{ height: '100%' }}>
            <List
              dataSource={stats.projectStats}
              renderItem={(item: any) => (
                <List.Item>
                   <div style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text strong>{item.project_name}</Text>
                      <Text type="secondary">{item.count}次</Text>
                    </div>
                    <Progress 
                      percent={Math.round((item.count / stats.totalUsage) * 100)} 
                      size="small" 
                      status="active" 
                      strokeColor="#52c41a"
                    />
                  </div>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      {/* Recent Activity */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col span={24}>
           <Card title="近期趋势" bordered={false}>
             <List
                grid={{ gutter: 16, column: 7 }}
                dataSource={stats.recentActivity}
                renderItem={(item: any) => (
                  <List.Item>
                    <Card size="small" style={{ textAlign: 'center', background: '#fafafa' }}>
                      <Statistic title={item.date} value={item.count} valueStyle={{ fontSize: 16 }} />
                    </Card>
                  </List.Item>
                )}
             />
           </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
