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
  message,
} from 'antd'
import {
  LeftOutlined,
  StarFilled,
} from '@ant-design/icons'
import Footer from '../components/Footer'
import { getLessonStats } from '../utils/learningPlan'

const { Title, Text } = Typography

/**
 * 收藏页面
 */
function FavoritesPage() {
  const navigate = useNavigate()
  const [favorites, setFavorites] = useState([])

  useEffect(() => {
    loadFavorites()
  }, [])

  const loadFavorites = () => {
    try {
      const favs = JSON.parse(localStorage.getItem('nce_favs') || '[]')
      // 加载每个收藏课程的统计信息
      const favoritesWithStats = favs.map((lessonId) => {
        const stats = getLessonStats(lessonId)
        return {
          key: lessonId,
          lessonId,
          lessonName: lessonId.split('/').pop() || lessonId,
          book: lessonId.split('/')[0],
          stats,
        }
      })
      setFavorites(favoritesWithStats)
    } catch (e) {
      console.error('Error loading favorites:', e)
      setFavorites([])
    }
  }

  const handleRemoveFavorite = (lessonId) => {
    try {
      const favs = JSON.parse(localStorage.getItem('nce_favs') || '[]')
      const newFavs = favs.filter(id => id !== lessonId)
      localStorage.setItem('nce_favs', JSON.stringify(newFavs))
      message.success('已取消收藏')
      loadFavorites()
    } catch (e) {
      console.error('Error removing favorite:', e)
    }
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
            <StarFilled style={{ marginRight: 12, color: '#faad14' }} />
            我的收藏
          </Title>
          <Text type="secondary" style={{ fontSize: 16 }}>
            快速访问你收藏的重要课程
          </Text>
        </div>

        {/* 收藏列表 */}
        <Card>
          {favorites.length > 0 ? (
            <>
              <Text type="secondary" style={{ fontSize: 14, marginBottom: 16, display: 'block' }}>
                共收藏 {favorites.length} 个课程
              </Text>
              <Table
                dataSource={favorites}
                pagination={{ pageSize: 15 }}
                columns={[
                  {
                    title: '课程',
                    dataIndex: 'lessonName',
                    key: 'lessonName',
                    render: (text, record) => (
                      <Space>
                        <StarFilled style={{ color: '#faad14' }} />
                        <Text strong>{text.replace(/^\d+&?\d*－/, '')}</Text>
                      </Space>
                    ),
                  },
                  {
                    title: '册',
                    dataIndex: 'book',
                    key: 'book',
                    render: (text) => (
                      <Tag color="blue">{getBookName(text)}</Tag>
                    ),
                  },
                  {
                    title: '学习次数',
                    key: 'totalTimes',
                    render: (_, record) => (
                      <Text type="secondary">
                        {record.stats?.totalTimes > 0 ? `已学 ${record.stats.totalTimes} 次` : '未学习'}
                      </Text>
                    ),
                  },
                  {
                    title: '操作',
                    key: 'action',
                    render: (_, record) => (
                      <Space>
                        <Button
                          type="link"
                          onClick={() => navigate(`/lesson#${record.lessonId}`)}
                        >
                          学习
                        </Button>
                        <Button
                          type="link"
                          danger
                          onClick={() => handleRemoveFavorite(record.lessonId)}
                        >
                          取消收藏
                        </Button>
                      </Space>
                    ),
                  },
                ]}
              />
            </>
          ) : (
            <Empty
              description="暂无收藏课程，点击课程卡片上的星星图标即可收藏"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          )}
        </Card>

        <Footer />
      </div>
    </div>
  )
}

export default FavoritesPage

