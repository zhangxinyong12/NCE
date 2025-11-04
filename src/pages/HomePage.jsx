import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Card, Empty, Button, Radio, Typography, Space } from 'antd'
import { StarOutlined, StarFilled } from '@ant-design/icons'
import Footer from '../components/Footer'
import { PlanSetupModal } from '../components/UserCenter'
import { UserInfoSetupModal } from '../components/UserInfoSetupModal'
import { isPlanSet, getLearningPlan, getLessonStats } from '../utils/learningPlan'
import { isUserInfoSet } from '../utils/userInfo'

const { Title, Text } = Typography

const BOOKS = [
  { key: 'NCE1', label: '第一册' },
  { key: 'NCE2', label: '第二册' },
  { key: 'NCE3', label: '第三册' },
  { key: 'NCE4', label: '第四册' },
]

const FAV_KEY = 'nce_favs'
const RECENT_KEY = 'nce_recents'

function HomePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [lessons, setLessons] = useState([])
  const [currentBook, setCurrentBook] = useState('NCE1')
  const [favorites, setFavorites] = useState(new Set())
  const [lastSeen, setLastSeen] = useState(null)
  const [showPlanSetup, setShowPlanSetup] = useState(false)
  const [showUserInfoSetup, setShowUserInfoSetup] = useState(false)

  // 从URL hash获取当前册
  useEffect(() => {
    const hash = location.hash.slice(1)
    if (hash && BOOKS.find(b => b.key === hash)) {
      setCurrentBook(hash)
    } else {
      // 如果 URL 中没有 hash 或 hash 无效，默认设置为第一册并更新 URL
      const defaultBook = 'NCE1'
      setCurrentBook(defaultBook)
      navigate(`/#${defaultBook}`, { replace: true })
    }
  }, [location, navigate])

  // 检查是否需要显示首次设置弹窗
  useEffect(() => {
    if (!isUserInfoSet()) {
      setShowUserInfoSetup(true)
    } else if (!isPlanSet()) {
      setShowPlanSetup(true)
    }
  }, [])

  // 加载收藏
  useEffect(() => {
    try {
      const favs = JSON.parse(localStorage.getItem(FAV_KEY) || '[]')
      setFavorites(new Set(favs))
    } catch (e) {
      console.error('Error loading favorites:', e)
    }
  }, [])

  // 加载课程数据
  useEffect(() => {
    if (currentBook) {
      loadLessons()
    }
  }, [currentBook])

  // 加载上次学习记录
  useEffect(() => {
    if (currentBook && lessons.length > 0) {
      loadLastSeen()
    }
  }, [currentBook, lessons])

  const loadLessons = async () => {
    if (!currentBook) {
      setLessons([])
      return
    }
    try {
      const res = await fetch('/static/data.json')
      if (!res.ok) throw new Error('Failed to load data')
      const data = await res.json()
      const bookNum = parseInt(currentBook.replace('NCE', '')) || 1
      setLessons(data[bookNum] || [])
    } catch (error) {
      console.error('Error loading lessons:', error)
      setLessons([])
    }
  }

  const loadLastSeen = () => {
    if (!currentBook || lessons.length === 0) {
      setLastSeen(null)
      return
    }
    try {
      const recRaw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
      const rec = recRaw
        .filter(x => x?.id && x.id.startsWith(currentBook + '/'))
        .sort((a, b) => (b.ts || 0) - (a.ts || 0))[0]

      if (rec && lessons.length > 0) {
        const lesson = lessons.find(
          l => `${currentBook}/${l.filename}` === rec.id
        )
        if (lesson) {
          const posMap = JSON.parse(localStorage.getItem('nce_lastpos') || '{}')
          const pos = posMap[rec.id]
          setLastSeen({ lesson, pos })
        } else {
          setLastSeen(null)
        }
      } else {
        setLastSeen(null)
      }
    } catch (e) {
      setLastSeen(null)
    }
  }

  const toggleFavorite = (id, e) => {
    e.preventDefault()
    e.stopPropagation()
    const newFavs = new Set(favorites)
    if (newFavs.has(id)) {
      newFavs.delete(id)
    } else {
      newFavs.add(id)
    }
    setFavorites(newFavs)
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(newFavs)))
    } catch (e) {
      console.error('Error saving favorites:', e)
    }
  }

  const handleLessonClick = (book, lesson) => {
    const id = `${book}/${lesson.filename}`
    try {
      sessionStorage.setItem('nce_resume', id)
      sessionStorage.setItem('nce_resume_play', '1')
    } catch (e) {}
    navigate(`/lesson#${id}`)
  }

  const getLessonNumber = (index) => {
    if (!currentBook) return `第${index + 1}课`
    const num = parseInt(currentBook.replace('NCE', '')) || 1
    return num === 1 ? `第${index * 2 + 1}&${index * 2 + 2}课` : `第${index + 1}课`
  }

  const formatTime = (seconds) => {
    if (!seconds || seconds < 0) return ''
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${String(secs).padStart(2, '0')}`
  }

  return (
    <div className="min-h-screen p-4 bg-gray-50">
      <div className="max-w-7xl mx-auto w-full relative">
        <header className="pt-8 pb-4 text-center">
          <Title level={1} style={{ marginBottom: 8, fontSize: 48, fontWeight: 700 }}>NCE Flow</Title>
          <Text type="secondary" style={{ fontSize: 17 }}>简约 · 高效 · 专注</Text>
          <div className="max-w-3xl mx-auto mt-4 flex justify-center">
            <Radio.Group
              value={currentBook}
              onChange={(e) => {
                const bookKey = e.target.value
                setCurrentBook(bookKey)
                navigate(`/#${bookKey}`, { replace: true })
              }}
              size="large"
              optionType="button"
              buttonStyle="solid"
            >
              {BOOKS.map((book) => (
                <Radio.Button key={book.key} value={book.key}>
                  {book.label}
                </Radio.Button>
              ))}
            </Radio.Group>
          </div>
        </header>

        <main className="pt-4 pb-6 max-w-5xl mx-auto w-full">
          {lastSeen && (() => {
            const lastSeenId = `${currentBook}/${lastSeen.lesson.filename}`
            const isLastSeenFav = favorites.has(lastSeenId)
            const lessonStats = getLessonStats(lastSeenId)
            const plan = getLearningPlan()
            
            // 计算总体进度百分比
            let progressPercent = 0
            if (plan) {
              const listenPercent = plan.listenTimes > 0 
                ? Math.min(100, Math.round(((lessonStats?.listenTimes || 0) / plan.listenTimes) * 100)) 
                : 0
              const copyPercent = plan.copyTimes > 0 
                ? Math.min(100, Math.round(((lessonStats?.copyTimes || 0) / plan.copyTimes) * 100)) 
                : 0
              const dictationPercent = plan.dictationTimes > 0 
                ? Math.min(100, Math.round(((lessonStats?.dictationTimes || 0) / plan.dictationTimes) * 100)) 
                : 0
              
              // 计算总体进度（三项的平均值）
              progressPercent = Math.round((listenPercent + copyPercent + dictationPercent) / 3)
            }
            
            return (
              <section className="mb-6">
                <Card
                  variant="borderless"
                  hoverable
                  onClick={() =>
                    handleLessonClick(currentBook, lastSeen.lesson)
                  }
                  style={{
                    borderRadius: 16,
                    // 使用线性渐变创建进度条效果：左侧是进度色，右侧是背景色
                    background: plan 
                      ? `linear-gradient(to right, 
                          #fcd34d ${progressPercent}%, 
                          #fff5f5 ${progressPercent}%, 
                          #fffbf0 100%)`
                      : 'linear-gradient(135deg, #fff5f5 0%, #fffbf0 100%)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                  styles={{
                    body: {
                      padding: '20px 28px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      position: 'relative',
                      zIndex: 1,
                    },
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'
                  }}
                >
                  {/* 进度条遮罩层，用于更明显的进度显示 */}
                  {plan && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: `${progressPercent}%`,
                        height: '100%',
                        background: 'linear-gradient(135deg, #fde68a 0%, #fcd34d 100%)',
                        opacity: 0.6,
                        transition: 'width 0.3s ease',
                        zIndex: 0,
                      }}
                    />
                  )}
                  <Button
                    type="text"
                    icon={isLastSeenFav ? <StarFilled /> : <StarOutlined />}
                    onClick={e => toggleFavorite(lastSeenId, e)}
                    style={{
                      position: 'absolute',
                      top: 16,
                      right: 16,
                      color: isLastSeenFav ? '#faad14' : '#d9d9d9',
                      fontSize: 20,
                      width: 40,
                      height: 40,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 10,
                      borderRadius: '50%',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.8)'
                      e.currentTarget.style.transform = 'scale(1.1)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent'
                      e.currentTarget.style.transform = 'scale(1)'
                    }}
                  />
                    <Space direction="vertical" size={6} style={{ flex: 1, paddingRight: 48, position: 'relative', zIndex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>上次学习</Text>
                        {plan && (
                          <Text strong style={{ fontSize: 14, color: '#92400e', fontWeight: 600 }}>
                            {progressPercent}%
                          </Text>
                        )}
                      </div>
                      <Title level={3} style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>{lastSeen.lesson.title}</Title>
                      {lastSeen.pos &&
                        (lastSeen.pos.t >= 0 || lastSeen.pos.idx >= 0) && (
                          <Text type="secondary" style={{ fontSize: 15, marginTop: 6 }}>
                          {lastSeen.pos.t >= 0
                            ? formatTime(lastSeen.pos.t)
                            : getLessonNumber(lastSeen.pos.idx || 0)}
                        </Text>
                      )}
                  </Space>
                </Card>
              </section>
            )
          })()}

          {lessons.length === 0 ? (
            <Empty description="加载课程数据失败" />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 w-full">
              {lessons.map((lesson, index) => {
                const id = `${currentBook}/${lesson.filename}`
                const isFav = favorites.has(id)
                const lessonStats = getLessonStats(id)
                return (
                  <Card
                    key={id}
                    variant="borderless"
                    hoverable
                    onClick={() => handleLessonClick(currentBook, lesson)}
                    style={{
                      borderRadius: 16,
                      background: '#ffffff',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                      transition: 'all 0.3s ease',
                      position: 'relative',
                      overflow: 'visible',
                    }}
                    styles={{
                      body: {
                        padding: '20px 24px',
                        position: 'relative',
                      },
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)'
                      e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.12)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'
                    }}
                  >
                    <Button
                      type="text"
                      icon={isFav ? <StarFilled /> : <StarOutlined />}
                      onClick={e => toggleFavorite(id, e)}
                      style={{
                        position: 'absolute',
                        top: 16,
                        right: 16,
                        color: isFav ? '#faad14' : '#d9d9d9',
                        fontSize: 20,
                        width: 40,
                        height: 40,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10,
                        borderRadius: '50%',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#fafafa'
                        e.currentTarget.style.transform = 'scale(1.1)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent'
                        e.currentTarget.style.transform = 'scale(1)'
                      }}
                    />
                    <Space direction="vertical" size={8} style={{ width: '100%', paddingRight: 48 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text type="secondary" style={{ fontSize: 13, fontWeight: 500, letterSpacing: 0.5 }}>
                          {getLessonNumber(index)}
                        </Text>
                      </div>
                      <Title level={4} style={{ margin: 0, fontSize: 20, fontWeight: 600, lineHeight: 1.5 }}>
                        {lesson.title}
                      </Title>
                      {lessonStats.totalTimes > 0 && (
                        <Text type="secondary" style={{ fontSize: 12, color: '#1890ff', marginTop: 4 }}>
                          已学 {lessonStats.totalTimes} 次
                        </Text>
                      )}
                    </Space>
                  </Card>
                )
              })}
            </div>
          )}
        </main>

        <Footer />
      </div>

      {/* 首次设置用户信息弹窗 */}
      <UserInfoSetupModal
        visible={showUserInfoSetup}
        onComplete={() => {
          setShowUserInfoSetup(false)
          // 如果还没设置计划，继续显示计划设置弹窗
          if (!isPlanSet()) {
            setShowPlanSetup(true)
          }
        }}
      />

      {/* 首次设置计划弹窗 */}
      <PlanSetupModal
        visible={showPlanSetup}
        onComplete={() => setShowPlanSetup(false)}
      />
    </div>
  )
}

export default HomePage

