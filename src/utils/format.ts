export function formatBytes(bytes?: number | null): string {
  if (bytes == null || bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export function formatTime(ms?: number | null, locale = 'zh-CN'): string {
  if (!ms) return '-'
  return new Date(ms).toLocaleString(locale, { hour12: false })
}

export function shortAddress(address?: string | null, head = 6, tail = 4): string {
  if (!address || address.length <= head + tail) return address || '-'
  return `${address.slice(0, head)}…${address.slice(-tail)}`
}

export function toBoolean(value: unknown): boolean {
  return value === true || value === 'true' || value === 1 || value === '1'
}
