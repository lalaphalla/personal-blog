import { apiUrl } from '../../config/api'

export const MEDIA_PAGE_SIZE = 12

export function formatMediaSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`
}

export function mediaHref(url: string) {
  return url.startsWith('/api/v1/') ? apiUrl(url.slice('/api/v1/'.length)) : url
}
