import { request } from './http'

export interface ExcalidrawData {
  type?: string
  version?: number
  source?: string
  elements?: unknown[]
  appState?: Record<string, unknown>
  files?: Record<string, unknown>
}

export interface DrawingSummary {
  id: number
  title: string
  tags: string[]
  elements_count: number
  created_at: string
  updated_at: string
}

export interface DrawingDetail extends DrawingSummary {
  data: ExcalidrawData
}

export function listDrawings(q?: string): Promise<DrawingSummary[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : ''
  return request<DrawingSummary[]>(`/admin/drawings${qs}`)
}

export function getDrawing(id: number): Promise<DrawingDetail> {
  return request<DrawingDetail>(`/admin/drawings/${id}`)
}

export function createDrawing(input: {
  title: string
  tags?: string[]
  data?: ExcalidrawData
}): Promise<DrawingDetail> {
  return request<DrawingDetail>('/admin/drawings', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateDrawing(
  id: number,
  input: Partial<{ title: string; tags: string[]; data: ExcalidrawData }>,
): Promise<DrawingDetail> {
  return request<DrawingDetail>(`/admin/drawings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export function deleteDrawing(id: number): Promise<void> {
  return request<void>(`/admin/drawings/${id}`, {
    method: 'DELETE',
  })
}
