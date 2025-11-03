/**
 * LRC 字幕解析工具
 * 解析LRC格式的字幕文件，提取时间戳和文本内容
 */

const LINE_RE = /^((?:\[\d+:\d+(?:\.\d+)?\])+)(.*)$/
const TIME_RE = /\[(\d+):(\d+(?:\.\d+)?)\]/g
const META_RE = /^\[(al|ar|ti|by):(.+)\]$/i

/**
 * 将时间标签转换为秒数
 * @param {string} tags - 时间标签字符串，如 "[0:12.5]"
 * @returns {number} 秒数
 */
export function timeTagsToSeconds(tags) {
  const m = /\[(\d+):(\d+(?:\.\d+)?)\]/.exec(tags)
  if (!m) return 0
  return parseInt(m[1], 10) * 60 + parseFloat(m[2])
}

/**
 * 判断字符串是否包含中日韩字符
 * @param {string} s - 待检测字符串
 * @returns {boolean}
 */
export function hasCJK(s) {
  return /[\u3400-\u9FFF\uF900-\uFAFF]/.test(s)
}

/**
 * 加载并解析LRC文件
 * @param {string} url - LRC文件URL
 * @returns {Promise<{meta: Object, items: Array}>}
 */
export async function loadLrc(url) {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Fetch failed ${url}`)
    const text = await response.text()

    const rows = text.replace(/\r/g, '').split('\n')
    const meta = { al: '', ar: '', ti: '', by: '' }
    const items = []

    for (let i = 0; i < rows.length; i++) {
      const raw = rows[i].trim()
      if (!raw) continue

      // 解析元数据
      const mm = raw.match(META_RE)
      if (mm) {
        meta[mm[1].toLowerCase()] = mm[2].trim()
        continue
      }

      // 解析时间轴和文本
      const m = raw.match(LINE_RE)
      if (!m) continue

      const tags = m[1]
      const start = timeTagsToSeconds(tags)
      let body = m[2].trim()
      let en = body,
        cn = ''

      // 处理双语字幕：用 | 分隔 或 下一行同时间戳
      if (body.includes('|')) {
        const parts = body.split('|')
        en = parts[0].trim()
        cn = (parts[1] || '').trim()
      } else if (i + 1 < rows.length) {
        const m2 = rows[i + 1].trim().match(LINE_RE)
        if (m2 && m2[1] === tags) {
          const text2 = m2[2].trim()
          if (hasCJK(text2)) {
            cn = text2
            i++
          }
        }
      }

      items.push({ start, en, cn })
    }

    // 计算每句的结束时间
    for (let i = 0; i < items.length; i++) {
      items[i].end = i + 1 < items.length ? items[i + 1].start : 0
    }

    return { meta, items }
  } catch (error) {
    console.error('Error loading LRC:', error)
    throw error
  }
}

