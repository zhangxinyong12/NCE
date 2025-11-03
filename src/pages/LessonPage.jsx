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
  Input,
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
  const [copyInputs, setCopyInputs] = useState({}) // 抄写模式的输入
  const [dictationInputs, setDictationInputs] = useState({}) // 默写模式的输入
  const [dictationErrorCounts, setDictationErrorCounts] = useState({}) // 默写模式的错误次数统计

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

  // 抄写/默写模式下记录每个句子是否已经检查过播放结束（防止重复触发）
  const practiceModeCheckedRef = useRef(new Set())

  // 抄写/默写模式：监听句子播放结束，如果输入不正确则自动重复播放
  useEffect(() => {
    if (!audioRef.current || (!isCopyMode && !isDictationMode) || items.length === 0 || currentIndex < 0) return

    const audio = audioRef.current
    
    // 检查当前句子是否播放完成
    const checkSentenceEnded = () => {
      if (!audio || currentIndex < 0 || currentIndex >= items.length) return
      
      const currentItem = items[currentIndex]
      const nextItem = items[currentIndex + 1]
      const sentenceEndTime = nextItem ? nextItem.start : duration
      const currentTime = audio.currentTime

      // 如果播放到句子结束时间（允许0.3秒的误差）
      if (currentTime >= sentenceEndTime - 0.3 && currentTime <= sentenceEndTime + 0.3) {
        const checkKey = `${currentIndex}_${Math.floor(sentenceEndTime)}`
        
        // 避免重复检查同一个句子结束点
        if (practiceModeCheckedRef.current.has(checkKey)) return
        practiceModeCheckedRef.current.add(checkKey)

        // 根据模式选择输入源和检查函数
        let userInput = ''
        let errors = []
        let isCorrect = false

        if (isCopyMode) {
          userInput = copyInputs[currentIndex] || ''
          errors = checkCopyErrors(userInput, currentItem.en || '')
          isCorrect = errors.length === 0
        } else if (isDictationMode) {
          userInput = dictationInputs[currentIndex] || ''
          errors = checkDictationErrors(userInput, currentItem.en || '')
          isCorrect = errors.length === 0
        }

        // 如果输入不正确，且用户有输入内容，自动重新播放当前句子
        if (!isCorrect && userInput.trim()) {
          setTimeout(() => {
            if (audio && currentIndex >= 0 && currentIndex < items.length) {
              const item = items[currentIndex]
              if (item) {
                seekTo(item.start)
                if (!isPlaying) {
                  togglePlayPause()
                }
                // 清除检查标志，允许下次检查
                practiceModeCheckedRef.current.delete(checkKey)
              }
            }
          }, 500) // 延迟500ms后重新播放，给用户一点反应时间
        } else {
          // 如果输入正确，清除检查标志
          practiceModeCheckedRef.current.delete(checkKey)
        }
      } else if (currentTime < sentenceEndTime - 0.5) {
        // 如果时间回退或跳转，清除该句子的所有检查标志
        const checkKey = `${currentIndex}_${Math.floor(sentenceEndTime)}`
        practiceModeCheckedRef.current.delete(checkKey)
      }
    }

    // 监听时间更新，检查是否播放到句子结束
    const handleTimeUpdate = () => {
      checkSentenceEnded()
    }

    audio.addEventListener('timeupdate', handleTimeUpdate)
    
    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate)
    }
  }, [audioRef, isCopyMode, isDictationMode, items, currentIndex, copyInputs, dictationInputs, duration, isPlaying, seekTo, togglePlayPause])

  // 当切换到非抄写/默写模式或切换句子时，清除检查标志
  useEffect(() => {
    if (!isCopyMode && !isDictationMode) {
      practiceModeCheckedRef.current.clear()
    }
  }, [isCopyMode, isDictationMode, currentIndex])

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
  const isCopyMode = readMode === 'copy'
  const isDictationMode = readMode === 'dictation'
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  // 检查抄写错误：比较用户输入和原句，标记错误的单词
  const checkCopyErrors = (userInput, correctText) => {
    if (!userInput || !correctText) return []
    const userWords = userInput.toLowerCase().trim().split(/\s+/)
    const correctWords = correctText.toLowerCase().trim().split(/\s+/)
    const errors = []
    
    for (let i = 0; i < userWords.length || i < correctWords.length; i++) {
      const userWord = userWords[i] || ''
      const correctWord = correctWords[i] || ''
      if (userWord !== correctWord) {
        errors.push(i)
      }
    }
    return errors
  }

  // 检查默写错误：听写模式下不校验大小写和标点符号
  const checkDictationErrors = (userInput, correctText) => {
    if (!userInput || !correctText) return []
    
    // 去除标点符号：只保留字母、数字和空格
    // 使用正则表达式去除所有标点符号
    const removePunctuation = (text) => {
      return text.toLowerCase().replace(/[^\w\s]/g, '').trim()
    }
    
    const userCleaned = removePunctuation(userInput)
    const correctCleaned = removePunctuation(correctText)
    
    // 按空格分割单词进行比较
    const userWords = userCleaned.split(/\s+/).filter(word => word.length > 0)
    const correctWords = correctCleaned.split(/\s+/).filter(word => word.length > 0)
    const errors = []
    
    // 比较去除标点后的单词
    for (let i = 0; i < userWords.length || i < correctWords.length; i++) {
      const userWord = userWords[i] || ''
      const correctWord = correctWords[i] || ''
      if (userWord !== correctWord) {
        errors.push(i)
      }
    }
    return errors
  }

  // 渲染带错误标记的文本
  const renderTextWithErrors = (userInput, correctText, errors) => {
    const userWords = userInput.trim().split(/\s+/)
    const correctWords = correctText.trim().split(/\s+/)
    
    return userWords.map((word, index) => {
      const isError = errors.includes(index)
      return (
        <span
          key={index}
          style={{
            color: isError ? '#ef4444' : '#1f2937',
            backgroundColor: isError ? '#fee2e2' : 'transparent',
            fontWeight: isError ? 600 : 400,
            padding: isError ? '2px 4px' : '0',
            borderRadius: isError ? '4px' : '0',
          }}
        >
          {word}
          {index < userWords.length - 1 && ' '}
        </span>
      )
    })
  }

  // 统一标点符号：将弯引号转换为直引号
  // 解决输入法自动输入弯引号与原文直引号不一致的问题
  const normalizePunctuation = (text) => {
    if (!text) return text
    return text
      // 弯单引号（左）' (U+2018) → 直单引号 '
      .replace(/\u2018/g, "'")
      // 弯单引号（右）' (U+2019) → 直单引号 '
      .replace(/\u2019/g, "'")
      // 弯双引号（左）" (U+201C) → 直双引号 "
      .replace(/\u201C/g, '"')
      // 弯双引号（右）" (U+201D) → 直双引号 "
      .replace(/\u201D/g, '"')
  }

  // 处理抄写输入
  const handleCopyInput = (index, value) => {
    // 统一标点符号，确保与原文一致
    const normalizedValue = normalizePunctuation(value)
    setCopyInputs(prev => ({
      ...prev,
      [index]: normalizedValue
    }))
  }

  // 处理默写输入
  const handleDictationInput = (index, value) => {
    // 统一标点符号，确保与原文一致
    const normalizedValue = normalizePunctuation(value)
    setDictationInputs(prev => ({
      ...prev,
      [index]: normalizedValue
    }))
  }

  // 处理默写检查：记录错误次数
  const handleDictationCheck = (index, userInput, correctText) => {
    const errors = checkDictationErrors(userInput, correctText)
    const isCorrect = errors.length === 0
    
    // 更新错误次数
    setDictationErrorCounts(prev => {
      const newCounts = { ...prev }
      if (isCorrect) {
        // 答案正确，重置错误次数
        newCounts[index] = 0
      } else {
        // 答案错误，增加错误次数
        newCounts[index] = (newCounts[index] || 0) + 1
      }
      return newCounts
    })
    
    return { errors, isCorrect }
  }

  // 键盘事件处理
  useEffect(() => {
    // 检查当前句子是否正确（用于抄写和默写模式）
    const checkCurrentSentence = (index) => {
      if (isCopyMode && copyInputs[index]) {
        const errors = checkCopyErrors(copyInputs[index], items[index]?.en || '')
        return errors.length === 0
      }
      if (isDictationMode && dictationInputs[index]) {
        const errors = checkDictationErrors(dictationInputs[index], items[index]?.en || '')
        return errors.length === 0
      }
      return false
    }

    // 跳转到下一句
    const moveToNextSentence = () => {
      if (currentIndex >= 0 && currentIndex < items.length - 1) {
        const nextIndex = currentIndex + 1
        setCurrentIndex(nextIndex)
        // 滚动到下一句
        setTimeout(() => {
          const element = document.querySelector(`[data-sentence-index="${nextIndex}"]`)
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }
        }, 100)
      }
    }
    const handleKeyDown = (e) => {
      // 如果正在输入文本，只处理回车键（Shift+Enter 换行）
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') {
        // 在输入框中，回车键检查并跳转（Shift+Enter 换行）
        if (e.key === 'Enter' && !e.shiftKey && (isCopyMode || isDictationMode)) {
          e.preventDefault()
          // 从 data-sentence-index 属性获取索引
          const cardElement = e.target.closest('[data-sentence-index]')
          if (cardElement) {
            const index = parseInt(cardElement.getAttribute('data-sentence-index'))
            const isCorrect = checkCurrentSentence(index)
            if (isCorrect && index < items.length - 1) {
              setCurrentIndex(index + 1)
              setTimeout(() => {
                const nextElement = document.querySelector(`[data-sentence-index="${index + 1}"]`)
                if (nextElement) {
                  nextElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  // 自动聚焦到下一个输入框
                  const nextInput = nextElement.querySelector('textarea')
                  if (nextInput) {
                    setTimeout(() => nextInput.focus(), 200)
                  }
                }
              }, 100)
            }
          }
        }
        return
      }

      // 空格键：播放/暂停（不在输入框中时）
      if (e.key === ' ' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') {
        e.preventDefault()
        togglePlayPause()
      }

      // 回车键：在抄写/默写模式下检查并跳转（不在输入框中时）
      if (e.key === 'Enter' && (isCopyMode || isDictationMode) && 
          e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') {
        e.preventDefault()
        if (currentIndex >= 0) {
          const isCorrect = checkCurrentSentence(currentIndex)
          if (isCorrect) {
            moveToNextSentence()
            // 自动聚焦到下一个输入框
            setTimeout(() => {
              const nextElement = document.querySelector(`[data-sentence-index="${currentIndex + 1}"]`)
              if (nextElement) {
                const nextInput = nextElement.querySelector('textarea')
                if (nextInput) {
                  nextInput.focus()
                }
              }
            }, 300)
          }
        }
      }

      // 方向键左：上一句
      if (e.key === 'ArrowLeft' && !e.shiftKey && 
          e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') {
        e.preventDefault()
        if (currentIndex > 0) {
          const prevIndex = currentIndex - 1
          setCurrentIndex(prevIndex)
          handleSentenceClick(prevIndex)
          setTimeout(() => {
            const element = document.querySelector(`[data-sentence-index="${prevIndex}"]`)
            if (element) {
              element.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
          }, 100)
        }
      }

      // 方向键右：下一句
      if (e.key === 'ArrowRight' && !e.shiftKey && 
          e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') {
        e.preventDefault()
        if (currentIndex < items.length - 1) {
          const nextIndex = currentIndex + 1
          setCurrentIndex(nextIndex)
          handleSentenceClick(nextIndex)
          setTimeout(() => {
            const element = document.querySelector(`[data-sentence-index="${nextIndex}"]`)
            if (element) {
              element.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
          }, 100)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isPlaying, togglePlayPause, currentIndex, items, isCopyMode, isDictationMode, copyInputs, dictationInputs, handleSentenceClick])

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto w-full px-4 py-6">
        <header className="text-center mb-6">
          <Title 
            level={1} 
            style={{ 
              marginBottom: 12, 
              fontSize: 36, 
              fontWeight: 700,
              color: '#1f2937'
            }}
          >
            {lessonData?.ti || '加载中...'}
          </Title>
          <Text type="secondary" style={{ fontSize: 15, display: 'block', marginBottom: 20 }}>
            {lessonData?.al || book} · {lessonData?.ar || ''}
          </Text>
          <div className="flex justify-center">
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
        <div className="mb-6">
          <Card
            bordered={false}
            style={{
              borderRadius: 16,
              background: '#ffffff',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            }}
          >
            <div className="flex items-center gap-4 flex-wrap">
              <Button 
                icon={<LeftOutlined />} 
                onClick={handleBack}
                style={{ borderRadius: 8 }}
              >
                返回
              </Button>
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Button
                  type="text"
                  icon={isPlaying ? <PauseCircleOutlined style={{ fontSize: 28 }} /> : <PlayCircleOutlined style={{ fontSize: 28 }} />}
                  onClick={togglePlayPause}
                  style={{
                    fontSize: 28,
                    width: 48,
                    height: 48,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                />
                <Text 
                  type="secondary" 
                  style={{ 
                    fontSize: 14, 
                    minWidth: 45,
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {formatTime(currentTime)}
                </Text>
                <div
                  onClick={handleProgressClick}
                  style={{
                    flex: 1,
                    height: 6,
                    background: '#e5e7eb',
                    borderRadius: 3,
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${progress}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)',
                      borderRadius: 3,
                      transition: 'width 0.2s ease',
                    }}
                  />
                </div>
                <Text 
                  type="secondary" 
                  style={{ 
                    fontSize: 14, 
                    minWidth: 45,
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {formatTime(duration)}
                </Text>
              </div>
              <Button 
                icon={<SettingOutlined />} 
                onClick={() => setSettingsVisible(true)}
                style={{ borderRadius: 8 }}
              >
                设置
              </Button>
            </div>
          </Card>
        </div>

        {/* 句子列表 */}
        <main className="space-y-4">
          {items.map((item, index) => {
            const isActive = currentIndex === index
            const isRevealed = revealedSentences.has(index)
            const shouldShowEn = langMode === 'en' || langMode === 'bi'
            const shouldShowCn = langMode === 'cn' || langMode === 'bi'

            return (
              <Card
                key={index}
                data-sentence-index={index}
                onClick={() => {
                  if (!isCopyMode && !isDictationMode) {
                    handleSentenceClick(index)
                  }
                }}
                hoverable={!isCopyMode && !isDictationMode}
                bordered={false}
                style={{
                  borderRadius: 12,
                  background: isActive 
                    ? 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)'
                    : '#ffffff',
                  border: isActive ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                  boxShadow: isActive 
                    ? '0 4px 12px rgba(59, 130, 246, 0.15)'
                    : '0 1px 3px rgba(0,0,0,0.05)',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                  position: 'relative',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)'
                    e.currentTarget.style.transform = 'translateY(-2px)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)'
                    e.currentTarget.style.transform = 'translateY(0)'
                  }
                }}
                bodyStyle={{
                  padding: '20px 24px',
                }}
              >
                <div className="space-y-3">
                  {/* 听读模式 */}
                  {isListenMode && (
                    <div className="flex justify-end mb-2">
                      <Button
                        type="text"
                        icon={isRevealed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                        onClick={(e) => toggleReveal(index, e)}
                        style={{
                          fontSize: 12,
                          height: 28,
                        }}
                      >
                        {isRevealed ? '隐藏' : '显示'}
                      </Button>
                    </div>
                  )}

                  {/* 抄写模式 */}
                  {isCopyMode && (
                    <div className="space-y-3">
                      <div 
                        style={{
                          fontSize: 18,
                          lineHeight: 1.6,
                          color: '#4b5563',
                          marginBottom: 8,
                        }}
                      >
                        {item.en}
                      </div>
                      <Input.TextArea
                        placeholder="请在此处抄写上面的英文句子（输入后按回车检查，正确则自动跳转下一句）"
                        value={copyInputs[index] || ''}
                        onChange={(e) => handleCopyInput(index, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            const errors = checkCopyErrors(copyInputs[index] || '', item.en)
                            const isCorrect = errors.length === 0
                            if (isCorrect && index < items.length - 1) {
                              setCurrentIndex(index + 1)
                              setTimeout(() => {
                                const element = document.querySelector(`[data-sentence-index="${index + 1}"]`)
                                if (element) {
                                  element.scrollIntoView({ behavior: 'smooth', block: 'center' })
                                  const nextInput = element.querySelector('textarea')
                                  if (nextInput) {
                                    setTimeout(() => nextInput.focus(), 200)
                                  }
                                }
                              }, 100)
                            }
                          }
                        }}
                        autoSize={{ minRows: 2, maxRows: 4 }}
                        style={{
                          fontSize: 18,
                          lineHeight: 1.6,
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                      {copyInputs[index] && (() => {
                        const errors = checkCopyErrors(copyInputs[index], item.en)
                        return (
                          <div style={{ marginTop: 8 }}>
                            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 6 }}>
                              {errors.length === 0 ? (
                                <span style={{ color: '#10b981', fontWeight: 500 }}>✓ 完全正确！</span>
                              ) : (
                                <span style={{ color: '#ef4444', fontWeight: 500 }}>
                                  发现 {errors.length} 处错误：
                                </span>
                              )}
                            </div>
                            {errors.length > 0 && (
                              <div style={{
                                fontSize: 16,
                                lineHeight: 1.6,
                                padding: '12px',
                                background: '#fef2f2',
                                borderRadius: 8,
                                border: '1px solid #fecaca',
                              }}>
                                {renderTextWithErrors(copyInputs[index], item.en, errors)}
                              </div>
                            )}
                          </div>
                        )
                      })()}
                    </div>
                  )}

                  {/* 默写模式 */}
                  {isDictationMode && (
                    <div className="space-y-3">
                      {/* 显示中文或播放按钮作为提示 */}
                      <div className="flex items-center justify-between mb-3">
                        {item.cn && (
                          <div 
                            style={{
                              fontSize: 16,
                              lineHeight: 1.6,
                              color: '#6b7280',
                              flex: 1,
                              marginRight: 12,
                            }}
                          >
                            {item.cn}
                          </div>
                        )}
                        <Button
                          type="text"
                          icon={<PlayCircleOutlined />}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleSentenceClick(index)
                          }}
                          style={{ flexShrink: 0 }}
                        >
                          播放
                        </Button>
                      </div>
                      <Input.TextArea
                        placeholder="根据中文或音频提示，在此处默写英文句子（输入后按回车检查，正确则自动跳转下一句）"
                        value={dictationInputs[index] || ''}
                        onChange={(e) => handleDictationInput(index, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            const { errors, isCorrect } = handleDictationCheck(
                              index, 
                              dictationInputs[index] || '', 
                              item.en
                            )
                            if (isCorrect && index < items.length - 1) {
                              setCurrentIndex(index + 1)
                              setTimeout(() => {
                                const element = document.querySelector(`[data-sentence-index="${index + 1}"]`)
                                if (element) {
                                  element.scrollIntoView({ behavior: 'smooth', block: 'center' })
                                  const nextInput = element.querySelector('textarea')
                                  if (nextInput) {
                                    setTimeout(() => nextInput.focus(), 200)
                                  }
                                }
                              }, 100)
                            }
                          }
                        }}
                        autoSize={{ minRows: 2, maxRows: 4 }}
                        style={{
                          fontSize: 18,
                          lineHeight: 1.6,
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                      {dictationInputs[index] && (() => {
                        const errors = checkDictationErrors(dictationInputs[index], item.en)
                        const errorCount = dictationErrorCounts[index] || 0
                        const shouldShowAnswer = errorCount >= 3 // 错误3次后显示答案
                        const isCorrect = errors.length === 0
                        
                        return (
                          <div style={{ marginTop: 8 }}>
                            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 6 }}>
                              {isCorrect ? (
                                <span style={{ color: '#10b981', fontWeight: 500 }}>✓ 完全正确！</span>
                              ) : (
                                <span style={{ color: '#ef4444', fontWeight: 500 }}>
                                  发现 {errors.length} 处错误
                                  {errorCount > 0 && `（已错误 ${errorCount} 次${shouldShowAnswer ? '，已显示答案' : ''}）`}
                                </span>
                              )}
                            </div>
                            {!isCorrect && errors.length > 0 && (
                              <div style={{
                                fontSize: 16,
                                lineHeight: 1.6,
                                padding: '12px',
                                background: '#fef2f2',
                                borderRadius: 8,
                                border: '1px solid #fecaca',
                                marginBottom: shouldShowAnswer ? 8 : 0,
                              }}>
                                {renderTextWithErrors(dictationInputs[index], item.en, errors)}
                              </div>
                            )}
                            {/* 错误3次后显示正确答案 */}
                            {shouldShowAnswer && !isCorrect && (
                              <div style={{
                                fontSize: 16,
                                lineHeight: 1.6,
                                padding: '12px',
                                background: '#fef3c7',
                                borderRadius: 8,
                                border: '1px solid #fcd34d',
                                color: '#92400e',
                                marginTop: errors.length > 0 ? 8 : 0,
                              }}>
                                <div style={{ fontSize: 12, marginBottom: 4, opacity: 0.8 }}>
                                  提示：已错误 3 次，显示正确答案：
                                </div>
                                {item.en}
                              </div>
                            )}
                          </div>
                        )
                      })()}
                    </div>
                  )}

                  {/* 普通模式（连读、点读） */}
                  {!isCopyMode && !isDictationMode && (
                    <>
                      {shouldShowEn && (
                        <div 
                          style={{
                            fontSize: 18,
                            lineHeight: 1.6,
                            color: isActive ? '#1e40af' : '#1f2937',
                            fontWeight: isActive ? 500 : 400,
                          }}
                        >
                          {item.en}
                        </div>
                      )}
                      {shouldShowCn && item.cn && (
                        <div 
                          style={{
                            fontSize: 16,
                            lineHeight: 1.6,
                            color: isActive ? '#1e3a8a' : '#4b5563',
                            marginTop: shouldShowEn ? 8 : 0,
                          }}
                        >
                          {item.cn}
                        </div>
                      )}
                    </>
                  )}
                </div>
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

