/**
 * 学习计划和统计管理工具
 * 管理用户的学习计划设置和学习统计数据
 */

// localStorage 键名
const PLAN_KEY = 'nce_learning_plan'
const STATS_KEY = 'nce_learning_stats'
const PLAN_SET_KEY = 'nce_plan_set'

/**
 * 获取默认学习计划
 */
export function getDefaultPlan() {
  return {
    lessonsPerDay: 1,        // 每天学习几课
    listenTimes: 3,          // 每课听几次
    copyTimes: 2,            // 每课抄写几次
    dictationTimes: 2,       // 每课默写几次
  }
}

/**
 * 获取学习计划
 */
export function getLearningPlan() {
  try {
    const saved = localStorage.getItem(PLAN_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
    return null
  } catch (e) {
    console.error('Error loading learning plan:', e)
    return null
  }
}

/**
 * 保存学习计划
 */
export function saveLearningPlan(plan) {
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plan))
    localStorage.setItem(PLAN_SET_KEY, 'true')
    return true
  } catch (e) {
    console.error('Error saving learning plan:', e)
    return false
  }
}

/**
 * 检查是否已设置计划
 */
export function isPlanSet() {
  return localStorage.getItem(PLAN_SET_KEY) === 'true'
}

/**
 * 获取学习统计数据
 */
export function getLearningStats() {
  try {
    const saved = localStorage.getItem(STATS_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
    return {}
  } catch (e) {
    console.error('Error loading learning stats:', e)
    return {}
  }
}

/**
 * 获取指定课程的学习统计
 */
export function getLessonStats(lessonId) {
  const stats = getLearningStats()
  return stats[lessonId] || {
    totalTimes: 0,        // 总学习次数
    listenTimes: 0,      // 听读次数
    copyTimes: 0,        // 抄写次数
    dictationTimes: 0,   // 默写次数
    lastStudyTime: null, // 最后学习时间
  }
}

/**
 * 记录学习次数
 * @param {string} lessonId - 课程ID，格式：'NCE1/001&002－Excuse Me'
 * @param {string} type - 学习类型：'listen' | 'copy' | 'dictation'
 */
export function recordStudy(lessonId, type = 'listen') {
  try {
    const stats = getLearningStats()
    if (!stats[lessonId]) {
      stats[lessonId] = {
        totalTimes: 0,
        listenTimes: 0,
        copyTimes: 0,
        dictationTimes: 0,
        lastStudyTime: null,
      }
    }

    // 增加对应类型的次数
    stats[lessonId][`${type}Times`] = (stats[lessonId][`${type}Times`] || 0) + 1
    // 增加总次数
    stats[lessonId].totalTimes = (stats[lessonId].totalTimes || 0) + 1
    // 更新最后学习时间
    stats[lessonId].lastStudyTime = Date.now()

    localStorage.setItem(STATS_KEY, JSON.stringify(stats))
    return true
  } catch (e) {
    console.error('Error recording study:', e)
    return false
  }
}

/**
 * 重置学习统计
 */
export function resetStats() {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify({}))
    return true
  } catch (e) {
    console.error('Error resetting stats:', e)
    return false
  }
}

/**
 * 获取所有课程的学习统计概览
 */
export function getStatsOverview() {
  const stats = getLearningStats()
  let totalLessons = 0
  let totalTimes = 0
  let totalListenTimes = 0
  let totalCopyTimes = 0
  let totalDictationTimes = 0

  Object.values(stats).forEach(lessonStats => {
    if (lessonStats.totalTimes > 0) {
      totalLessons++
      totalTimes += lessonStats.totalTimes
      totalListenTimes += lessonStats.listenTimes || 0
      totalCopyTimes += lessonStats.copyTimes || 0
      totalDictationTimes += lessonStats.dictationTimes || 0
    }
  })

  return {
    totalLessons,
    totalTimes,
    totalListenTimes,
    totalCopyTimes,
    totalDictationTimes,
  }
}

