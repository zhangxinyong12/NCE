import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Card, Empty, Button, Radio } from 'antd'
import { StarOutlined, StarFilled } from '@ant-design/icons'
import Footer from '../components/Footer'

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
    <div className="min-h-screen p-5 relative bg-warm-50">
      <div className="max-w-[1200px] mx-auto relative z-10 w-full">
        <header className="py-10 pb-6 text-center relative">
          <h1 className="text-4xl text-brown-800 font-semibold mb-2.5 tracking-tight">NCE Flow</h1>
          <p className="text-brown-500 m-0 text-base font-normal">简约 · 高效 · 专注</p>
          <div className="max-w-[780px] mx-auto mt-5 flex justify-center items-center">
            <Radio.Group
              value={currentBook}
              onChange={(e) => {
                const bookKey = e.target.value
                setCurrentBook(bookKey)
                navigate(`/#${bookKey}`, { replace: true })
              }}
              size="large"
              className="bg-warm-100 border border-warm-200 rounded-xl p-1 [&_.ant-radio-button-wrapper]:border-0 [&_.ant-radio-button-wrapper]:rounded-lg [&_.ant-radio-button-wrapper]:bg-transparent [&_.ant-radio-button-wrapper]:text-brown-600 [&_.ant-radio-button-wrapper]:font-medium [&_.ant-radio-button-wrapper]:px-6 [&_.ant-radio-button-wrapper]:py-2.5 [&_.ant-radio-button-wrapper]:transition-all [&_.ant-radio-button-wrapper]:duration-300 [&_.ant-radio-button-wrapper]:m-0 [&_.ant-radio-button-wrapper]:h-auto [&_.ant-radio-button-wrapper]:leading-normal [&_.ant-radio-button-wrapper:first-child]:rounded-l-lg [&_.ant-radio-button-wrapper:last-child]:rounded-r-lg [&_.ant-radio-button-wrapper:not(:first-child)::before]:hidden [&_.ant-radio-button-wrapper:hover:not(.ant-radio-button-wrapper-checked)]:bg-warm-200 [&_.ant-radio-button-wrapper:hover:not(.ant-radio-button-wrapper-checked)]:text-brown-800 [&_.ant-radio-button-wrapper-checked]:bg-white [&_.ant-radio-button-wrapper-checked]:text-brown-800 [&_.ant-radio-button-wrapper-checked]:shadow-md [&_.ant-radio-button-wrapper-checked]:font-semibold [&_.ant-radio-button-wrapper-checked:hover]:bg-white [&_.ant-radio-button-wrapper-checked:hover]:text-brown-900 [&_.ant-radio-button-wrapper-checked:hover]:shadow-lg"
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

        <main className="py-2.5 pb-10 max-w-[780px] mx-auto w-full">
          {lastSeen && (
            <section className="mb-5 py-2 px-1">
              <Card
                className="border-l-4 border-solid cursor-pointer bg-warm-100 transition-all duration-300 ease-in-out flex items-center justify-between hover:bg-warm-200 hover:-translate-y-0.5 hover:shadow-lg relative"
                hoverable
                onClick={() =>
                  handleLessonClick(currentBook, lastSeen.lesson)
                }
              >
                <div className="flex-1 relative [&::before]:content-['继续学习'] [&::before]:absolute [&::before]:-top-1.5 [&::before]:left-0 [&::before]:text-[10px] [&::before]:font-semibold [&::before]:text-brown-500 [&::before]:bg-warm-50 [&::before]:px-1.5 [&::before]:rounded [&::before]:tracking-wide [&::before]:uppercase">
                  <div className="text-[11px] font-semibold text-brown-400 tracking-wide uppercase mb-1.5">上次学习</div>
                  <div className="text-lg font-semibold leading-relaxed text-brown-800 mt-1">{lastSeen.lesson.title}</div>
                  {lastSeen.pos &&
                    (lastSeen.pos.t >= 0 || lastSeen.pos.idx >= 0) && (
                      <div className="text-sm text-brown-500 mt-1">
                        {lastSeen.pos.t >= 0
                          ? formatTime(lastSeen.pos.t)
                          : getLessonNumber(lastSeen.pos.idx || 0)}
                      </div>
                    )}
                </div>
                <div className="text-xl text-brown-400 ml-3">→</div>
              </Card>
            </section>
          )}

          {lessons.length === 0 ? (
            <Empty description="加载课程数据失败" className="flex justify-center items-center min-h-[400px]" />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3 w-full">
              {lessons.map((lesson, index) => {
                const id = `${currentBook}/${lesson.filename}`
                const isFav = favorites.has(id)
                return (
                  <Card
                    key={id}
                    className="lesson-item bg-white border border-warm-200 rounded-xl p-6 transition-all duration-300 cursor-pointer shadow-md relative min-h-[140px] flex flex-col hover:-translate-y-1 hover:shadow-lg hover:border-warm-300 [&_.ant-card-body]:p-0 [&_.ant-card-body]:relative [&_.ant-card-body]:h-full [&_.ant-card-body]:flex [&_.ant-card-body]:flex-col"
                    hoverable
                    onClick={() => handleLessonClick(currentBook, lesson)}
                  >
                    <Button
                      type="text"
                      icon={isFav ? <StarFilled /> : <StarOutlined />}
                      onClick={e => toggleFavorite(id, e)}
                      className={`absolute top-3 right-3 z-10 transition-opacity duration-200 text-brown-400 p-1 w-7 h-7 flex items-center justify-center hover:text-amber-600 hover:scale-110 ${isFav ? 'text-amber-600 opacity-100' : 'opacity-0'} [.lesson-item:hover_&]:opacity-100`}
                    />
                    <div className="flex flex-col justify-start min-w-0 flex-1 pt-2 gap-2">
                      <div className="text-[11px] font-semibold text-brown-400 tracking-wide uppercase mb-1.5">{getLessonNumber(index)}</div>
                      <div className="text-lg font-semibold leading-relaxed text-brown-800 mt-1">{lesson.title}</div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </main>

        <Footer />
      </div>
    </div>
  )
}

export default HomePage

