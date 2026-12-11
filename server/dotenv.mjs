/**
 * 轻量 .env 加载器（无第三方依赖）。
 * 行为对齐 ztncui 使用的 dotenv：已存在的进程环境变量优先，不覆盖。
 * 支持 KEY=VALUE、export KEY=VALUE、行尾注释与单/双引号。
 */
import fs from 'node:fs'

export function loadDotEnv(file) {
  let content
  try {
    content = fs.readFileSync(file, 'utf8')
  } catch {
    return {}
  }

  const result = {}
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const withoutExport = line.replace(/^export\s+/, '')
    const eq = withoutExport.indexOf('=')
    if (eq < 0) continue
    const key = withoutExport.slice(0, eq).trim()
    if (!key) continue
    let value = withoutExport.slice(eq + 1).trim()
    // 去掉成对引号
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    } else {
      // 未加引号时剥离行尾注释
      const hash = value.indexOf(' #')
      if (hash >= 0) value = value.slice(0, hash).trim()
    }
    result[key] = value
    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }
  return result
}
