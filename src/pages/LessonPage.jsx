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
  Progress,
  Row,
  Col,
} from 'antd'
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  LeftOutlined,
  SettingOutlined,
  SoundOutlined,
  EditOutlined,
  FileTextOutlined,
} from '@ant-design/icons'
import { useAudioPlayer } from '../hooks/useAudioPlayer'
import { loadLrc } from '../utils/lrcParser'
import Footer from '../components/Footer'
import SettingsPanel from '../components/SettingsPanel'
import { recordStudy, getLearningPlan, getLessonStats } from '../utils/learningPlan'

const { Title, Text } = Typography

const MODE_KEY = 'readMode'
const FOLLOW_KEY = 'autoFollow'
const AFTER_PLAY_KEY = 'afterPlay'
const RECENT_KEY = 'nce_recents'
const LASTPOS_KEY = 'nce_lastpos'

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
  const [settingsVisible, setSettingsVisible] = useState(false)
  const [copyInputs, setCopyInputs] = useState({}) // 抄写模式的输入
  const [dictationInputs, setDictationInputs] = useState({}) // 默写模式的输入
  const [dictationErrorCounts, setDictationErrorCounts] = useState({}) // 默写模式的错误次数统计
  const [plan, setPlan] = useState(null) // 学习计划
  const [lessonStats, setLessonStats] = useState(null) // 当前课程统计

  // 从URL获取课程信息
  const hash = decodeURIComponent(location.hash.slice(1))
  const [book, ...rest] = hash ? hash.split('/') : []
  const base = rest.join('/')
  const lessonId = book && base ? `${book}/${base}` : null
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

  // 加载学习计划和当前课程统计
  useEffect(() => {
    if (lessonId) {
      const savedPlan = getLearningPlan()
      setPlan(savedPlan)
      const stats = getLessonStats(lessonId)
      setLessonStats(stats)
    }
  }, [lessonId])

  // 定期更新学习统计（每2秒更新一次，确保实时显示）
  useEffect(() => {
    if (!lessonId) return
    
    const updateStats = () => {
      const stats = getLessonStats(lessonId)
      setLessonStats(stats)
    }
    
    // 立即更新一次
    updateStats()
    
    // 每2秒更新一次
    const interval = setInterval(updateStats, 2000)
    
    return () => clearInterval(interval)
  }, [lessonId])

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

  // 使用 useRef 存储当前的句子索引，避免闭包问题
  const currentIndexRef = useRef(currentIndex)
  useEffect(() => {
    currentIndexRef.current = currentIndex
  }, [currentIndex])

  // 记录学习次数：监听音频播放完成，记录听读次数
  const listenedRef = useRef(new Set()) // 记录已统计过的播放位置，避免重复统计
  useEffect(() => {
    if (!audioRef.current || !book || !base || !isPlaying) return

    const audio = audioRef.current
    const lessonId = `${book}/${base}`

    const handleEnded = () => {
      // 音频播放完成时，记录一次听读
      const progressKey = `${Math.floor(currentTime)}`
      if (!listenedRef.current.has(progressKey)) {
        recordStudy(lessonId, 'listen')
        listenedRef.current.add(progressKey)
        // 清理旧的记录，只保留最近100个
        if (listenedRef.current.size > 100) {
          const keys = Array.from(listenedRef.current)
          listenedRef.current.clear()
          keys.slice(-50).forEach(key => listenedRef.current.add(key))
        }
      }
    }

    const handleTimeUpdate = () => {
      // 当播放进度超过90%时，记录一次听读（避免因播放中断导致未统计）
      if (duration > 0 && currentTime > 0 && currentTime / duration > 0.9) {
        const progressKey = `${Math.floor(currentTime)}`
        if (!listenedRef.current.has(progressKey)) {
          recordStudy(lessonId, 'listen')
          listenedRef.current.add(progressKey)
        }
      }
    }

    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('timeupdate', handleTimeUpdate)

    return () => {
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('timeupdate', handleTimeUpdate)
    }
  }, [book, base, isPlaying, currentTime, duration])

  // 记录抄写和默写次数：当用户完成所有句子时记录一次
  const completedSentencesRef = useRef(new Set()) // 记录已完成的句子索引
  const lastCompletedCountRef = useRef(0) // 记录上次完成的句子数量
  
  useEffect(() => {
    if (!book || !base || items.length === 0) return
    
    const lessonId = `${book}/${base}`
    const isCopyMode = readMode === 'copy'
    const isDictationMode = readMode === 'dictation'

    if (isCopyMode || isDictationMode) {
      // 检查所有句子是否完成
      let completedCount = 0
      items.forEach((item, index) => {
        let userInput = ''
        let isCorrect = false

        if (isCopyMode && copyInputs[index]) {
          userInput = copyInputs[index]
          // 简单检查：输入不为空且长度相近
          isCorrect = userInput.trim().length > 0 && Math.abs(userInput.trim().length - (item.en || '').trim().length) < 10
        } else if (isDictationMode && dictationInputs[index]) {
          userInput = dictationInputs[index]
          // 简单检查：输入不为空且长度相近
          isCorrect = userInput.trim().length > 0 && Math.abs(userInput.trim().length - (item.en || '').trim().length) < 10
        }

        if (isCorrect) {
          completedCount++
        }
      })

      // 如果完成的句子数量增加且达到一定比例（比如80%），记录一次练习
      if (completedCount > lastCompletedCountRef.current && completedCount >= items.length * 0.8) {
        const checkKey = `${lessonId}_${isCopyMode ? 'copy' : 'dictation'}`
        if (!completedSentencesRef.current.has(checkKey)) {
          completedSentencesRef.current.add(checkKey)
          if (isCopyMode) {
            recordStudy(lessonId, 'copy')
          } else if (isDictationMode) {
            recordStudy(lessonId, 'dictation')
          }
        }
      }
      
      lastCompletedCountRef.current = completedCount
    } else {
      // 切换到非练习模式时，清除记录
      completedSentencesRef.current.clear()
      lastCompletedCountRef.current = 0
    }
  }, [book, base, readMode, items, copyInputs, dictationInputs])

  // 保存学习记录：记录当前课程和播放进度
  // 使用 useRef 存储保存函数，避免频繁重新创建
  const saveRecordRef = useRef(null)

  useEffect(() => {
    if (!book || !base || items.length === 0) {
      saveRecordRef.current = null
      return
    }

    const lessonId = `${book}/${base}`
    
    // 保存学习记录的函数
    const saveLearningRecord = () => {
      try {
        // 获取当前播放位置信息（使用 ref 获取最新的索引值）
        const pos = {
          t: audioRef.current?.currentTime || -1,  // 播放时间（秒）
          idx: currentIndexRef.current >= 0 ? currentIndexRef.current : -1,  // 当前句子索引
        }

        // 保存播放位置
        const posMap = JSON.parse(localStorage.getItem(LASTPOS_KEY) || '{}')
        posMap[lessonId] = pos
        localStorage.setItem(LASTPOS_KEY, JSON.stringify(posMap))

        // 保存最近学习记录
        const recents = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
        // 移除已存在的相同课程记录
        const filteredRecents = recents.filter(r => r.id !== lessonId)
        // 添加新记录到开头
        filteredRecents.unshift({
          id: lessonId,
          ts: Date.now(),  // 时间戳
        })
        // 只保留最近100条记录
        const limitedRecents = filteredRecents.slice(0, 100)
        localStorage.setItem(RECENT_KEY, JSON.stringify(limitedRecents))
      } catch (e) {
        console.error('Error saving learning record:', e)
      }
    }

    // 将保存函数保存到 ref，供其他地方调用
    saveRecordRef.current = saveLearningRecord

    // 首次加载时保存一次
    saveLearningRecord()

    // 定期保存播放进度（每5秒保存一次，避免频繁写入）
    const saveInterval = setInterval(() => {
      if (audioRef.current && saveRecordRef.current) {
        saveRecordRef.current()
      }
    }, 5000)

    // 组件卸载时保存一次
    return () => {
      clearInterval(saveInterval)
      if (saveRecordRef.current) {
        saveRecordRef.current()
      }
      saveRecordRef.current = null
    }
  }, [book, base, items.length])

  // 当播放进度或句子索引变化时，保存记录（防抖处理）
  useEffect(() => {
    if (!saveRecordRef.current || !book || !base) return
    
    // 延迟保存，避免过于频繁的写入
    const timer = setTimeout(() => {
      if (saveRecordRef.current) {
        saveRecordRef.current()
      }
    }, 1000)  // 1秒防抖

    return () => clearTimeout(timer)
  }, [currentIndex, currentTime, book, base])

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
    const isCopyMode = readMode === 'copy'
    const isDictationMode = readMode === 'dictation'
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
  }, [audioRef, readMode, items, currentIndex, copyInputs, dictationInputs, duration, isPlaying, seekTo, togglePlayPause])

  // 当切换到非抄写/默写模式或切换句子时，清除检查标志
  useEffect(() => {
    const isCopyMode = readMode === 'copy'
    const isDictationMode = readMode === 'dictation'
    if (!isCopyMode && !isDictationMode) {
      practiceModeCheckedRef.current.clear()
    }
  }, [readMode, currentIndex])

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
    const isCopyMode = readMode === 'copy'
    const isDictationMode = readMode === 'dictation'
    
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
  }, [isPlaying, togglePlayPause, currentIndex, items, readMode, copyInputs, dictationInputs, handleSentenceClick])

  return (
    <div>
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
            variant="borderless"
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

        {/* 学习计划进度 */}
        {plan && lessonId && (
          <div className="mb-6">
            <Card
              variant="borderless"
              style={{
                borderRadius: 16,
                background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                border: '1px solid #bfdbfe',
              }}
            >
              <div style={{ padding: '16px 20px' }}>
                <Text strong style={{ fontSize: 15, marginBottom: 16, display: 'block', color: '#1e40af' }}>
                  学习计划进度
                </Text>
                <Row gutter={[16, 16]}>
                  <Col xs={24} sm={8}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <Space>
                          <SoundOutlined style={{ color: '#3b82f6' }} />
                          <Text type="secondary" style={{ fontSize: 13 }}>听读</Text>
                        </Space>
                        <Text strong style={{ fontSize: 14, color: '#1e40af' }}>
                          {lessonStats?.listenTimes || 0} / {plan.listenTimes}
                        </Text>
                      </div>
                      <Progress
                        percent={plan.listenTimes > 0 ? Math.min(100, Math.round(((lessonStats?.listenTimes || 0) / plan.listenTimes) * 100)) : 0}
                        strokeColor={{
                          '0%': '#3b82f6',
                          '100%': '#2563eb',
                        }}
                        showInfo={false}
                        size="small"
                      />
                    </div>
                  </Col>
                  <Col xs={24} sm={8}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <Space>
                          <EditOutlined style={{ color: '#10b981' }} />
                          <Text type="secondary" style={{ fontSize: 13 }}>抄写</Text>
                        </Space>
                        <Text strong style={{ fontSize: 14, color: '#059669' }}>
                          {lessonStats?.copyTimes || 0} / {plan.copyTimes}
                        </Text>
                      </div>
                      <Progress
                        percent={plan.copyTimes > 0 ? Math.min(100, Math.round(((lessonStats?.copyTimes || 0) / plan.copyTimes) * 100)) : 0}
                        strokeColor={{
                          '0%': '#10b981',
                          '100%': '#059669',
                        }}
                        showInfo={false}
                        size="small"
                      />
                    </div>
                  </Col>
                  <Col xs={24} sm={8}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <Space>
                          <FileTextOutlined style={{ color: '#f59e0b' }} />
                          <Text type="secondary" style={{ fontSize: 13 }}>默写</Text>
                        </Space>
                        <Text strong style={{ fontSize: 14, color: '#d97706' }}>
                          {lessonStats?.dictationTimes || 0} / {plan.dictationTimes}
                        </Text>
                      </div>
                      <Progress
                        percent={plan.dictationTimes > 0 ? Math.min(100, Math.round(((lessonStats?.dictationTimes || 0) / plan.dictationTimes) * 100)) : 0}
                        strokeColor={{
                          '0%': '#f59e0b',
                          '100%': '#d97706',
                        }}
                        showInfo={false}
                        size="small"
                      />
                    </div>
                  </Col>
                </Row>
              </div>
            </Card>
          </div>
        )}

        {/* 句子列表 */}
        <main className="space-y-4">
          {items.map((item, index) => {
            const isActive = currentIndex === index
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
                variant="borderless"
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
                styles={{
                  body: {
                    padding: '20px 24px',
                  },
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
              >
                <div className="space-y-3">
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

                  {/* 普通模式（连读、点读、听读） */}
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

