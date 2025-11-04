import { useState, useEffect } from 'react'
import {
  Modal,
  Form,
  InputNumber,
  Button,
  Typography,
  Space,
  Statistic,
  Card,
  Divider,
  Empty,
  message,
  Row,
  Col,
  Table,
  Tag,
} from 'antd'
import {
  UserOutlined,
  BookOutlined,
  SoundOutlined,
  EditOutlined,
  CopyOutlined,
  StarFilled,
} from '@ant-design/icons'
import {
  getLearningPlan,
  saveLearningPlan,
  getStatsOverview,
  getLearningStats,
  resetStats,
  getDefaultPlan,
} from '../utils/learningPlan'

const { Title, Text } = Typography

/**
 * 首次设置计划的弹窗组件
 */
export function PlanSetupModal({ visible, onComplete }) {
  const [form] = Form.useForm()

  const handleFinish = (values) => {
    const success = saveLearningPlan(values)
    if (success) {
      message.success('计划设置成功！')
      onComplete()
    } else {
      message.error('保存失败，请重试')
    }
  }

  return (
    <Modal
      title="设置学习计划"
      open={visible}
      closable={false}
      maskClosable={false}
      footer={null}
      width={600}
      centered
    >
      <div style={{ padding: '20px 0' }}>
        <Text type="secondary" style={{ fontSize: 14, marginBottom: 24, display: 'block' }}>
          欢迎使用 NCE Flow！请先设置你的学习计划，帮助我们更好地追踪你的学习进度。
        </Text>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          initialValues={getDefaultPlan()}
        >
          <Form.Item
            label="每天学习几课"
            name="lessonsPerDay"
            rules={[{ required: true, message: '请输入每天学习的课程数量' }]}
          >
            <InputNumber
              min={1}
              max={10}
              style={{ width: '100%' }}
              placeholder="例如：1"
            />
          </Form.Item>
          <Form.Item
            label="每课听读几次"
            name="listenTimes"
            rules={[{ required: true, message: '请输入每课听读的次数' }]}
          >
            <InputNumber
              min={1}
              max={20}
              style={{ width: '100%' }}
              placeholder="例如：3"
            />
          </Form.Item>
          <Form.Item
            label="每课抄写几次"
            name="copyTimes"
            rules={[{ required: true, message: '请输入每课抄写的次数' }]}
          >
            <InputNumber
              min={0}
              max={20}
              style={{ width: '100%' }}
              placeholder="例如：2"
            />
          </Form.Item>
          <Form.Item
            label="每课默写几次"
            name="dictationTimes"
            rules={[{ required: true, message: '请输入每课默写的次数' }]}
          >
            <InputNumber
              min={0}
              max={20}
              style={{ width: '100%' }}
              placeholder="例如：2"
            />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large">
              开始学习
            </Button>
          </Form.Item>
        </Form>
      </div>
    </Modal>
  )
}

/**
 * 用户中心组件
 */
export function UserCenter({ visible, onClose, onNavigateToLesson }) {
  const [plan, setPlan] = useState(null)
  const [statsOverview, setStatsOverview] = useState(null)
  const [lessonStats, setLessonStats] = useState([])
  const [favorites, setFavorites] = useState([])
  const [showPlanForm, setShowPlanForm] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    if (visible) {
      loadData()
    }
  }, [visible])

  const loadData = () => {
    const savedPlan = getLearningPlan()
    setPlan(savedPlan)
    const overview = getStatsOverview()
    setStatsOverview(overview)
    
    // 加载详细课程统计
    const allStats = getLearningStats()
    const statsList = Object.entries(allStats)
      .map(([lessonId, stats]) => ({
        key: lessonId,
        lessonId,
        lessonName: lessonId.split('/').pop() || lessonId,
        ...stats,
      }))
      .filter(item => item.totalTimes > 0)
      .sort((a, b) => (b.totalTimes || 0) - (a.totalTimes || 0))
    setLessonStats(statsList)
    
    // 加载收藏列表
    try {
      const favs = JSON.parse(localStorage.getItem('nce_favs') || '[]')
      setFavorites(favs)
    } catch (e) {
      console.error('Error loading favorites:', e)
      setFavorites([])
    }
    
    if (savedPlan) {
      form.setFieldsValue(savedPlan)
    }
  }

  const handlePlanSave = (values) => {
    const success = saveLearningPlan(values)
    if (success) {
      message.success('计划更新成功！')
      setPlan(values)
      setShowPlanForm(false)
      loadData()
    } else {
      message.error('保存失败，请重试')
    }
  }

  const handleResetStats = () => {
    Modal.confirm({
      title: '确认重置',
      content: '确定要重置所有学习统计数据吗？此操作不可恢复。',
      okText: '确认',
      cancelText: '取消',
      onOk: () => {
        resetStats()
        message.success('统计数据已重置')
        loadData()
      },
    })
  }

  return (
    <Modal
      title={
        <Space>
          <UserOutlined />
          <span>学习中心和统计</span>
        </Space>
      }
      open={visible}
      onCancel={onClose}
      footer={null}
      width={900}
      styles={{
        body: {
          maxHeight: '80vh',
          overflowY: 'auto',
        },
      }}
    >
      <div style={{ padding: '8px 0' }}>
        {/* 学习计划 */}
        <Card
          title={
            <Space>
              <BookOutlined />
              <span>学习计划</span>
            </Space>
          }
          extra={
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => setShowPlanForm(!showPlanForm)}
            >
              {showPlanForm ? '取消编辑' : '编辑计划'}
            </Button>
          }
          style={{ marginBottom: 24 }}
        >
          {showPlanForm ? (
            <Form
              form={form}
              layout="vertical"
              onFinish={handlePlanSave}
              initialValues={plan || getDefaultPlan()}
            >
              <Form.Item
                label="每天学习几课"
                name="lessonsPerDay"
                rules={[{ required: true, message: '请输入每天学习的课程数量' }]}
              >
                <InputNumber min={1} max={10} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                label="每课听读几次"
                name="listenTimes"
                rules={[{ required: true, message: '请输入每课听读的次数' }]}
              >
                <InputNumber min={1} max={20} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                label="每课抄写几次"
                name="copyTimes"
                rules={[{ required: true, message: '请输入每课抄写的次数' }]}
              >
                <InputNumber min={0} max={20} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                label="每课默写几次"
                name="dictationTimes"
                rules={[{ required: true, message: '请输入每课默写的次数' }]}
              >
                <InputNumber min={0} max={20} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit">
                  保存计划
                </Button>
              </Form.Item>
            </Form>
          ) : (
            plan ? (
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div>
                  <Text type="secondary">每天学习：</Text>
                  <Text strong style={{ fontSize: 16 }}>{plan.lessonsPerDay} 课</Text>
                </div>
                <div>
                  <Text type="secondary">每课听读：</Text>
                  <Text strong style={{ fontSize: 16 }}>{plan.listenTimes} 次</Text>
                </div>
                <div>
                  <Text type="secondary">每课抄写：</Text>
                  <Text strong style={{ fontSize: 16 }}>{plan.copyTimes} 次</Text>
                </div>
                <div>
                  <Text type="secondary">每课默写：</Text>
                  <Text strong style={{ fontSize: 16 }}>{plan.dictationTimes} 次</Text>
                </div>
              </Space>
            ) : (
              <Empty description="暂未设置学习计划" />
            )
          )}
        </Card>

        {/* 学习统计概览 */}
        <Card
          title={
            <Space>
              <SoundOutlined />
              <span>学习统计</span>
            </Space>
          }
          style={{ marginBottom: 24 }}
        >
          {statsOverview && statsOverview.totalLessons > 0 ? (
            <div>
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
              <Divider />
              <Button danger onClick={handleResetStats} style={{ marginTop: 16 }}>
                重置统计数据
              </Button>
            </div>
          ) : (
            <Empty description="暂无学习数据，开始学习后会自动记录" />
          )}
        </Card>

        {/* 详细课程统计 */}
        {lessonStats.length > 0 && (
          <Card
            title={
              <Space>
                <CopyOutlined />
                <span>课程学习详情</span>
              </Space>
            }
            style={{ marginBottom: 24 }}
          >
            <Table
              dataSource={lessonStats}
              pagination={{ pageSize: 10 }}
              columns={[
                {
                  title: '课程',
                  dataIndex: 'lessonName',
                  key: 'lessonName',
                  render: (text) => (
                    <Text strong>{text.replace(/^\d+&?\d*－/, '')}</Text>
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
              ]}
            />
          </Card>
        )}

        {/* 我的收藏 */}
        <Card
          title={
            <Space>
              <StarFilled style={{ color: '#faad14' }} />
              <span>我的收藏</span>
              <Tag color="gold">{favorites.length} 个</Tag>
            </Space>
          }
        >
          {favorites.length > 0 ? (
            <div>
              <Text type="secondary" style={{ fontSize: 13, marginBottom: 12, display: 'block' }}>
                收藏功能可以帮助你快速找到重要的课程。点击课程名称可以跳转到课程页面。
              </Text>
              <Table
                dataSource={favorites.map((lessonId, index) => ({
                  key: lessonId,
                  lessonId,
                  lessonName: lessonId.split('/').pop() || lessonId,
                  book: lessonId.split('/')[0],
                }))}
                pagination={{ pageSize: 10 }}
                size="small"
                columns={[
                  {
                    title: '课程',
                    dataIndex: 'lessonName',
                    key: 'lessonName',
                    render: (text, record) => (
                      <Button
                        type="link"
                        onClick={() => {
                          if (onNavigateToLesson) {
                            onNavigateToLesson(record.lessonId)
                            onClose()
                          }
                        }}
                        style={{ padding: 0, height: 'auto' }}
                      >
                        <Text strong style={{ color: '#1890ff' }}>
                          {text.replace(/^\d+&?\d*－/, '')}
                        </Text>
                      </Button>
                    ),
                  },
                  {
                    title: '册',
                    dataIndex: 'book',
                    key: 'book',
                    render: (text) => {
                      const bookMap = {
                        'NCE1': '第一册',
                        'NCE2': '第二册',
                        'NCE3': '第三册',
                        'NCE4': '第四册',
                      }
                      return <Text type="secondary">{bookMap[text] || text}</Text>
                    },
                  },
                ]}
              />
            </div>
          ) : (
            <Empty description="暂无收藏课程，点击课程卡片上的星星图标即可收藏" />
          )}
        </Card>
      </div>
    </Modal>
  )
}

