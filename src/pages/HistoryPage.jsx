import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Card,
  Button,
  Typography,
  Table,
  Tag,
  Empty,
  Space,
  Statistic,
  Row,
  Col,
  message,
} from 'antd'
import {
  LeftOutlined,
  HistoryOutlined,
  SoundOutlined,
  CopyOutlined,
  FileTextOutlined,
} from '@ant-design/icons'
import {
  getLearningStats,
  getStatsOverview,
  resetStats,
} from '../utils/learningPlan'
import Footer from '../components/Footer'

const { Title, Text } = Typography

/**
 * 学习历史页面
 */
function HistoryPage() {
  const navigate = useNavigate()
  const [lessonStats, setLessonStats] = useState([])
  const [statsOverview, setStatsOverview] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    // 加载详细课程统计
    const allStats = getLearningStats()
    const statsList = Object.entries(allStats)
      .map(([lessonId, stats]) => ({
        key: lessonId,
        lessonId,
        lessonName: lessonId.split('/').pop() || lessonId,
        book: lessonId.split('/')[0],
        ...stats,
      }))
      .filter(item => item.totalTimes > 0)
      .sort((a, b) => (b.totalTimes || 0) - (a.totalTimes || 0))
    setLessonStats(statsList)

    // 加载统计概览
    const overview = getStatsOverview()
    setStatsOverview(overview)
  }

  const handleResetStats = () => {
    if (window.confirm('确定要重置所有学习统计数据吗？此操作不可恢复。')) {
      resetStats()
      message.success('统计数据已重置')
      loadData()
    }
  }

  const formatDate = (timestamp) => {
    if (!timestamp) return '-'
    const date = new Date(timestamp)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getBookName = (book) => {
    const bookMap = {
      'NCE1': '第一册',
      'NCE2': '第二册',
      'NCE3': '第三册',
      'NCE4': '第四册',
    }
    return bookMap[book] || book
  }

  return (
    <div className="min-h-screen p-4 bg-gray-50">
      <div className="max-w-6xl mx-auto w-full">
        {/* 返回按钮 */}
        <Button
          icon={<LeftOutlined />}
          onClick={() => navigate('/')}
          style={{ marginBottom: 24 }}
        >
          返回首页
        </Button>

        {/* 页面标题 */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={1} style={{ marginBottom: 8, fontSize: 36, fontWeight: 700 }}>
            <HistoryOutlined style={{ marginRight: 12 }} />
            学习历史
          </Title>
          <Text type="secondary" style={{ fontSize: 16 }}>
            查看你的学习进度和统计数据
          </Text>
        </div>

        {/* 统计概览 */}
        {statsOverview && statsOverview.totalLessons > 0 && (
          <Card style={{ marginBottom: 24 }}>
            <Row gutter={[16, 16]}>
              <Col xs={12} sm={12} md={6}>
                <Statistic
                  title="已学课程"
                  value={statsOverview.totalLessons}
                  suffix="课"
                />
              </Col>
              <Col xs={12} sm={12} md={6}>
                <Statistic
                  title="总学习次数"
                  value={statsOverview.totalTimes}
                  suffix="次"
                />
              </Col>
              <Col xs={12} sm={12} md={6}>
                <Statistic
                  title="听读次数"
                  value={statsOverview.totalListenTimes}
                  suffix="次"
                  prefix={<SoundOutlined />}
                />
              </Col>
              <Col xs={12} sm={12} md={6}>
                <Statistic
                  title="练习次数"
                  value={statsOverview.totalCopyTimes + statsOverview.totalDictationTimes}
                  suffix="次"
                  prefix={<CopyOutlined />}
                />
              </Col>
            </Row>
          </Card>
        )}

        {/* 课程学习详情 */}
        <Card
          title={
            <Space>
              <FileTextOutlined />
              <span>课程学习详情</span>
            </Space>
          }
          extra={
            lessonStats.length > 0 && (
              <Button danger onClick={handleResetStats}>
                重置统计数据
              </Button>
            )
          }
        >
          {lessonStats.length > 0 ? (
            <Table
              dataSource={lessonStats}
              pagination={{ pageSize: 15 }}
              columns={[
                {
                  title: '课程',
                  dataIndex: 'lessonName',
                  key: 'lessonName',
                  render: (text, record) => (
                    <Space>
                      <Text strong>{text.replace(/^\d+&?\d*－/, '')}</Text>
                      <Tag color="blue">{getBookName(record.book)}</Tag>
                    </Space>
                  ),
                },
                {
                  title: '总次数',
                  dataIndex: 'totalTimes',
                  key: 'totalTimes',
                  sorter: (a, b) => a.totalTimes - b.totalTimes,
                  render: (text) => <Tag color="blue">{text} 次</Tag>,
                },
                {
                  title: '听读',
                  dataIndex: 'listenTimes',
                  key: 'listenTimes',
                  sorter: (a, b) => (a.listenTimes || 0) - (b.listenTimes || 0),
                  render: (text) => <Text type="secondary">{text || 0} 次</Text>,
                },
                {
                  title: '抄写',
                  dataIndex: 'copyTimes',
                  key: 'copyTimes',
                  sorter: (a, b) => (a.copyTimes || 0) - (b.copyTimes || 0),
                  render: (text) => <Text type="secondary">{text || 0} 次</Text>,
                },
                {
                  title: '默写',
                  dataIndex: 'dictationTimes',
                  key: 'dictationTimes',
                  sorter: (a, b) => (a.dictationTimes || 0) - (b.dictationTimes || 0),
                  render: (text) => <Text type="secondary">{text || 0} 次</Text>,
                },
                {
                  title: '最后学习',
                  dataIndex: 'lastStudyTime',
                  key: 'lastStudyTime',
                  sorter: (a, b) => (a.lastStudyTime || 0) - (b.lastStudyTime || 0),
                  render: (text) => (
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {formatDate(text)}
                    </Text>
                  ),
                },
                {
                  title: '操作',
                  key: 'action',
                  render: (_, record) => (
                    <Button
                      type="link"
                      onClick={() => navigate(`/lesson#${record.lessonId}`)}
                    >
                      继续学习
                    </Button>
                  ),
                },
              ]}
            />
          ) : (
            <Empty description="暂无学习数据，开始学习后会自动记录" />
          )}
        </Card>

        <Footer />
      </div>
    </div>
  )
}

export default HistoryPage

