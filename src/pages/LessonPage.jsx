import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Button,
  Card,
  Segmented,
  Modal,
  Radio,
  Space,
  Drawer,
  Typography,
} from 'antd'
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  LeftOutlined,
  SettingOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
} from '@ant-design/icons'
import { useAudioPlayer } from '../hooks/useAudioPlayer'
import { loadLrc } from '../utils/lrcParser'
import Footer from '../components/Footer'
import SettingsPanel from '../components/SettingsPanel'

const { Title, Text } = Typography

const MODE_KEY = 'readMode'
const FOLLOW_KEY = 'autoFollow'
const AFTER_PLAY_KEY = 'afterPlay'
const REVEALED_SENTENCES_KEY = 'nce_revealed_sentences'

function LessonPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [lessonData, setLessonData] = useState(null)
  const [items, setItems] = useState([])
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [langMode, setLangMode] = useState('bi') // 'en' | 'bi' | 'cn'
  const [readMode, setReadMode] = useState('continuous')
  const [autoFollow, setAutoFollow] = useState(false)
  const [afterPlay, setAfterPlay] = useState('none')
  const [revealedSentences, setRevealedSentences] = useState(new Set())
  const [settingsVisible, setSettingsVisible] = useState(false)

  // 从URL获取课程信息
  const hash = decodeURIComponent(location.hash.slice(1))
  const [book, ...rest] = hash ? hash.split('/') : []
  const base = rest.join('/')
  // 音频和字幕文件路径（需要放在public目录下，或通过服务器访问）
  const mp3 = book && base ? `/${book}/${base}.mp3` : null
  const lrc = book && base ? `/${book}/${base}.lrc` : null

  const {
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    togglePlayPause,
    seekTo,
    setRate,
    audioRef,
  } = useAudioPlayer(mp3)

  // 加载设置
  useEffect(() => {
    const savedLang = localStorage.getItem('nce_lang_mode') || 'bi'
    const savedReadMode = localStorage.getItem(MODE_KEY) || 'continuous'
    const savedAutoFollow = localStorage.getItem(FOLLOW_KEY) === 'true'
    const savedAfterPlay = localStorage.getItem(AFTER_PLAY_KEY) || 'none'
    setLangMode(savedLang)
    setReadMode(savedReadMode)
    setAutoFollow(savedAutoFollow)
    setAfterPlay(savedAfterPlay)
  }, [])

  // 加载LRC字幕
  useEffect(() => {
    if (!lrc) return
    loadLrc(lrc)
      .then(({ meta, items: parsedItems }) => {
        setLessonData(meta)
        setItems(parsedItems)
      })
      .catch(err => {
        console.error('Error loading LRC:', err)
      })
  }, [lrc])

  // 根据当前播放时间更新高亮句子
  useEffect(() => {
    if (!audioRef.current || items.length === 0 || !isPlaying) return

    const updateHighlight = () => {
      if (!audioRef.current) return
      const time = audioRef.current.currentTime
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        const nextItem = items[i + 1]
        const endTime = nextItem ? nextItem.start : duration

        if (time >= item.start && time < endTime) {
          if (currentIndex !== i) {
            setCurrentIndex(i)
            scrollToSentence(i)
          }
          break
        }
      }
    }

    const interval = setInterval(updateHighlight, 200)
    return () => clearInterval(interval)
  }, [items, duration, currentIndex, isPlaying])

  // 点击句子播放
  const handleSentenceClick = (index) => {
    if (!audioRef.current || !items[index]) return
    const item = items[index]
    seekTo(item.start)
    if (!isPlaying) {
      togglePlayPause()
    }
    setCurrentIndex(index)
  }

  // 滚动到指定句子
  const scrollToSentence = (index) => {
    if (!autoFollow) return
    const element = document.querySelector(`[data-sentence-index="${index}"]`)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  // 切换句子显示（听读模式）
  const toggleReveal = (index, e) => {
    e?.stopPropagation()
    const newRevealed = new Set(revealedSentences)
    if (newRevealed.has(index)) {
      newRevealed.delete(index)
    } else {
      newRevealed.add(index)
    }
    setRevealedSentences(newRevealed)
    // 保存到localStorage
    try {
      const id = `${book}/${base}`
      const allRevealed = JSON.parse(
        localStorage.getItem(REVEALED_SENTENCES_KEY) || '{}'
      )
      allRevealed[id] = Array.from(newRevealed)
      localStorage.setItem(REVEALED_SENTENCES_KEY, JSON.stringify(allRevealed))
    } catch (e) {}
  }

  // 格式化时间
  const formatTime = (seconds) => {
    if (!isFinite(seconds) || seconds < 0) return '0:00'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${String(secs).padStart(2, '0')}`
  }

  // 进度条点击
  const handleProgressClick = (e) => {
    if (!audioRef.current || !duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const percentage = clickX / rect.width
    seekTo(percentage * duration)
  }

  // 返回首页
  const handleBack = () => {
    navigate(`/#${book}`)
  }

  if (!hash || !book || !base) {
    return (
      <div className="lesson-page">
        <Button onClick={() => navigate('/')}>返回首页</Button>
      </div>
    )
  }

  const isListenMode = readMode === 'listen'
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <div className="lesson-page">
      <div className="container">
        <header className="hero">
          <Title level={1} id="lessonTitle">
            {lessonData?.ti || '加载中...'}
          </Title>
          <Text type="secondary" id="lessonSub">
            {lessonData?.al || book} · {lessonData?.ar || ''}
          </Text>
          <div className="seg-wrap">
            <Segmented
              options={[
                { label: 'EN', value: 'en' },
                { label: 'EN+CN', value: 'bi' },
                { label: 'CN', value: 'cn' },
              ]}
              value={langMode}
              onChange={(value) => {
                setLangMode(value)
                localStorage.setItem('nce_lang_mode', value)
              }}
              size="large"
            />
          </div>
        </header>

        {/* 播放器工具栏 */}
        <div className="toolbar">
          <div className="player">
            <Button icon={<LeftOutlined />} onClick={handleBack}>
              返回
            </Button>
            <div className="custom-player">
              <Button
                type="text"
                icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                onClick={togglePlayPause}
                size="large"
              />
              <div className="time-display">{formatTime(currentTime)}</div>
              <div className="progress-container" onClick={handleProgressClick}>
                <div className="progress-bar">
                  <div
                    className="progress-filled"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
              <div className="time-display">{formatTime(duration)}</div>
            </div>
            <Button icon={<SettingOutlined />} onClick={() => setSettingsVisible(true)}>
              设置
            </Button>
          </div>
        </div>

        {/* 句子列表 */}
        <main className="sentences">
          {items.map((item, index) => {
            const isActive = currentIndex === index
            const isRevealed = revealedSentences.has(index)
            const shouldShowEn = langMode === 'en' || langMode === 'bi'
            const shouldShowCn = langMode === 'cn' || langMode === 'bi'

            return (
              <Card
                key={index}
                data-sentence-index={index}
                className={`sentence ${isActive ? 'active' : ''} ${
                  isListenMode && !isRevealed ? 'listen-mode' : ''
                }`}
                onClick={() => handleSentenceClick(index)}
                hoverable
              >
                {isListenMode && (
                  <Button
                    type="text"
                    icon={isRevealed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                    className="reveal-btn"
                    onClick={(e) => toggleReveal(index, e)}
                  >
                    {isRevealed ? '隐藏' : '显示'}
                  </Button>
                )}
                {shouldShowEn && (
                  <div className="en">
                    {item.en}
                  </div>
                )}
                {shouldShowCn && item.cn && (
                  <div className="cn">
                    {item.cn}
                  </div>
                )}
              </Card>
            )
          })}
        </main>

        <Footer />
      </div>

      {/* 设置面板 */}
      <SettingsPanel
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
        playbackRate={playbackRate}
        onRateChange={setRate}
        readMode={readMode}
        onReadModeChange={setReadMode}
        autoFollow={autoFollow}
        onAutoFollowChange={setAutoFollow}
        afterPlay={afterPlay}
        onAfterPlayChange={setAfterPlay}
      />
    </div>
  )
}

export default LessonPage

