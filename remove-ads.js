/**
 * 批量删除所有 LRC 文件中的广告行
 * 删除格式为 [by:更多学习内容，请到VeryCD.com搜索"露珠"] 的行
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

// 获取当前文件所在目录
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
 * 递归查找所有 LRC 文件
 */
function findLrcFiles(dir, fileList = []) {
  const files = readdirSync(dir)
  
  files.forEach(file => {
    const filePath = join(dir, file)
    const stat = statSync(filePath)
    
    if (stat.isDirectory()) {
      // 跳过 node_modules 目录
      if (file !== 'node_modules') {
        findLrcFiles(filePath, fileList)
      }
    } else if (file.endsWith('.lrc')) {
      fileList.push(filePath)
    }
  })
  
  return fileList
}

// 查找所有 LRC 文件
const lrcFiles = findLrcFiles(__dirname)

console.log(`找到 ${lrcFiles.length} 个 LRC 文件`)

let processedCount = 0
let removedCount = 0

// 处理每个文件
lrcFiles.forEach(file => {
  try {
    // 读取文件内容
    const content = readFileSync(file, 'utf-8')
    const lines = content.split(/\r?\n/)
    
    // 过滤掉包含 [by: 的行
    const filteredLines = lines.filter(line => {
      // 匹配 [by: 开头的行（忽略前后空白）
      const trimmed = line.trim()
      if (trimmed.startsWith('[by:')) {
        removedCount++
        return false
      }
      return true
    })
    
    // 如果有行被删除，则保存文件
    if (filteredLines.length !== lines.length) {
      writeFileSync(file, filteredLines.join('\n'), 'utf-8')
      processedCount++
      console.log(`✓ 已处理: ${file} (删除了 ${lines.length - filteredLines.length} 行)`)
    }
  } catch (error) {
    console.error(`✗ 处理文件失败: ${file}`, error.message)
  }
})

console.log('\n处理完成！')
console.log(`- 处理了 ${processedCount} 个文件`)
console.log(`- 共删除了 ${removedCount} 行广告`)

