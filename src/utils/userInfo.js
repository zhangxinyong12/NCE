/**
 * 用户信息管理工具
 * 管理用户的头像和昵称信息
 */

const USER_INFO_KEY = 'nce_user_info'

/**
 * 默认用户信息
 */
export function getDefaultUserInfo() {
  return {
    nickname: '学习者',
    avatar: null, // null 表示使用默认头像
  }
}

/**
 * 获取用户信息
 */
export function getUserInfo() {
  try {
    const saved = localStorage.getItem(USER_INFO_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
    return getDefaultUserInfo()
  } catch (e) {
    console.error('Error loading user info:', e)
    return getDefaultUserInfo()
  }
}

/**
 * 保存用户信息
 */
export function saveUserInfo(userInfo) {
  try {
    localStorage.setItem(USER_INFO_KEY, JSON.stringify(userInfo))
    return true
  } catch (e) {
    console.error('Error saving user info:', e)
    return false
  }
}

/**
 * 检查是否已设置用户信息
 */
export function isUserInfoSet() {
  try {
    const saved = localStorage.getItem(USER_INFO_KEY)
    return saved !== null
  } catch (e) {
    return false
  }
}

/**
 * 将图片文件转换为 base64
 */
export function imageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

