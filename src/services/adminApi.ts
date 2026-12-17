import { request } from './http'
import type { Post, PostInput, PostPage, PostStatus } from '../types/blog'
import { compressImageForUpload } from '../utils/imageCompression'

export interface AdminListParams {
  page?: number
  limit?: number
  status?: PostStatus
}

export interface UploadedImage {
  filename: string
  url: string
  thumbnail_url?: string | null
  size_bytes: number
  created_at: number
}

export type PrivateMediaKind = 'journal_image' | 'book_file' | 'book_cover'

export interface PrivateMediaItem {
  kind: PrivateMediaKind
  filename: string
  size_bytes: number
  url: string | null
  owners: { id: number; title: string; in_trash: boolean }[]
}

export function adminListPrivateMedia(signal: AbortSignal): Promise<PrivateMediaItem[]> {
  return request<PrivateMediaItem[]>('/admin/uploads/private', { signal, cache: 'no-store' })
}

export interface JournalMediaMoveResult {
  moved: string[]
  skipped: { filename: string; reason: string }[]
}

export function adminMoveJournalImages(filenames: string[]): Promise<JournalMediaMoveResult> {
  return request<JournalMediaMoveResult>('/admin/uploads/private/move-journal', {
    method: 'POST',
    body: JSON.stringify({ filenames }),
  })
}

export function adminListImages(collection: 'media' | 'trash'): Promise<UploadedImage[]> {
  return request<UploadedImage[]>(collection === 'trash' ? '/admin/uploads/trash' : '/admin/uploads')
}

export function adminTrashImage(filename: string): Promise<void> {
  return request<void>(`/admin/uploads/media/${encodeURIComponent(filename)}`, { method: 'DELETE' })
}

export function adminRestoreImage(filename: string): Promise<void> {
  return request<void>(`/admin/uploads/trash/${encodeURIComponent(filename)}/restore`, { method: 'POST' })
}

export function adminPurgeImages(filenames: string[]): Promise<void> {
  return request<void>('/admin/uploads/trash/purge', {
    method: 'POST',
    body: JSON.stringify({ filenames }),
  })
}

export function adminClearMediaTrash(): Promise<void> {
  return request<void>('/admin/uploads/trash', { method: 'DELETE' })
}

export async function adminUploadImage(file: File): Promise<Pick<UploadedImage, 'url' | 'filename'>> {
  const prepared = await compressImageForUpload(file)
  const data = new FormData()
  data.append('file', prepared)
  return request<Pick<UploadedImage, 'url' | 'filename'>>('/admin/uploads', { method: 'POST', body: data })
}

export function adminListPosts(params: AdminListParams = {}): Promise<PostPage> {
  const search = new URLSearchParams()
  if (params.page !== undefined) search.set('page', String(params.page))
  if (params.limit !== undefined) search.set('limit', String(params.limit))
  if (params.status !== undefined) search.set('status', params.status)
  const query = search.toString()
  return request<PostPage>(`/admin/posts${query ? `?${query}` : ''}`)
}

export function adminGetPost(id: number): Promise<Post> {
  return request<Post>(`/admin/posts/${id}`)
}

export function adminCreatePost(input: PostInput): Promise<Post> {
  return request<Post>('/admin/posts', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function adminUpdatePost(id: number, input: PostInput): Promise<Post> {
  return request<Post>(`/admin/posts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export function adminDeletePost(id: number): Promise<void> {
  return request<void>(`/admin/posts/${id}`, { method: 'DELETE' })
}

export function adminPublishPost(id: number): Promise<Post> {
  return request<Post>(`/admin/posts/${id}/publish`, { method: 'POST' })
}

export function adminUnpublishPost(id: number): Promise<Post> {
  return request<Post>(`/admin/posts/${id}/unpublish`, { method: 'POST' })
}
