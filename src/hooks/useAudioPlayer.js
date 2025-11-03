import { useState, useEffect, useRef, useCallback } from 'react'

/**
 * 音频播放器自定义Hook
 * 管理音频播放状态和控制
 */
export function useAudioPlayer(audioSrc) {
  const audioRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1.0)
  const [volume, setVolume] = useState(1.0)

  // 初始化音频元素
  useEffect(() => {
    if (!audioSrc) return

    // 创建新的音频元素
    if (!audioRef.current) {
      audioRef.current = new Audio()
    }
    
    const audio = audioRef.current
    audio.src = audioSrc
    audio.preload = 'auto'

    // 事件监听
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime)
    const handleLoadedMetadata = () => setDuration(audio.duration)
    const handlePlay = () => setIsPlaying(true)
    const handlePause = () => setIsPlaying(false)
    const handleEnded = () => setIsPlaying(false)

    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    audio.addEventListener('play', handlePlay)
    audio.addEventListener('pause', handlePause)
    audio.addEventListener('ended', handleEnded)

    // 恢复保存的倍速和音量
    try {
      const savedRate = parseFloat(localStorage.getItem('audioPlaybackRate'))
      if (!isNaN(savedRate) && savedRate > 0) {
        audio.playbackRate = savedRate
        setPlaybackRate(savedRate)
      }
      const savedVolume = parseFloat(localStorage.getItem('nce_volume'))
      if (!isNaN(savedVolume) && savedVolume >= 0 && savedVolume <= 1) {
        audio.volume = savedVolume
        setVolume(savedVolume)
      }
    } catch (e) {
      console.error('Error loading saved settings:', e)
    }

    // 加载音频
    audio.load()

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      audio.removeEventListener('play', handlePlay)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('ended', handleEnded)
      audio.pause()
      audio.src = ''
    }
  }, [audioSrc])

  // 播放/暂停
  const togglePlayPause = useCallback(async () => {
    if (!audioRef.current) return
    try {
      if (isPlaying) {
        audioRef.current.pause()
      } else {
        await audioRef.current.play()
      }
    } catch (error) {
      console.error('Error toggling play/pause:', error)
    }
  }, [isPlaying])

  // 跳转到指定时间
  const seekTo = useCallback((time) => {
    if (!audioRef.current) return
    audioRef.current.currentTime = Math.max(0, Math.min(time, duration))
  }, [duration])

  // 设置播放倍速
  const setRate = useCallback((rate) => {
    if (!audioRef.current) return
    audioRef.current.playbackRate = rate
    setPlaybackRate(rate)
    try {
      localStorage.setItem('audioPlaybackRate', rate.toString())
    } catch (e) {
      console.error('Error saving playback rate:', e)
    }
  }, [])

  // 设置音量
  const setVol = useCallback((vol) => {
    if (!audioRef.current) return
    const newVol = Math.max(0, Math.min(1, vol))
    audioRef.current.volume = newVol
    setVolume(newVol)
    try {
      localStorage.setItem('nce_volume', newVol.toString())
    } catch (e) {
      console.error('Error saving volume:', e)
    }
  }, [])

  return {
    audioRef,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    volume,
    togglePlayPause,
    seekTo,
    setRate,
    setVol,
    play: () => audioRef.current?.play(),
    pause: () => audioRef.current?.pause(),
  }
}

