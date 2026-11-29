import { request } from './http'

export type ProjectStatus = 'active' | 'idea' | 'paused' | 'done'
export type ProjectColor = 'primary' | 'success' | 'warning' | 'error' | 'info' | 'purple'

export interface ProjectTaskBrief {
  id: number
  title: string
  due_date: string | null
  priority: string
  is_completed: boolean
}

export interface ProjectNoteBrief {
  id: number
  title: string
  tags: string[]
  updated_at: string
}

export interface ProjectItem {
  id: number
  name: string
  description: string | null
  status: ProjectStatus
  color: ProjectColor
  tag: string | null
  repo_url: string | null
  live_url: string | null
  target_date: string | null
  tasks_open: number
  tasks_done: number
  tasks_total: number
  progress: number
  notes_count: number
  created_at: string
  updated_at: string
}

export interface ProjectDetail extends ProjectItem {
  tasks: ProjectTaskBrief[]
  notes: ProjectNoteBrief[]
}

export interface ProjectSummary {
  total: number
  active: number
  idea: number
  paused: number
  done: number
}

export interface ProjectListOut {
  summary: ProjectSummary
  items: ProjectItem[]
}

export interface ProjectCreateInput {
  name: string
  description?: string | null
  status?: ProjectStatus
  color?: ProjectColor
  tag?: string | null
  repo_url?: string | null
  live_url?: string | null
  target_date?: string | null
}

export interface ProjectUpdateInput {
  name?: string
  description?: string | null
  status?: ProjectStatus
  color?: ProjectColor
  tag?: string | null
  repo_url?: string | null
  live_url?: string | null
  target_date?: string | null
}

export function listProjects(status: ProjectStatus | 'all' = 'all'): Promise<ProjectListOut> {
  const query = status === 'all' ? '' : `?status=${encodeURIComponent(status)}`
  return request<ProjectListOut>(`/admin/projects${query}`)
}

export function getProject(id: number): Promise<ProjectDetail> {
  return request<ProjectDetail>(`/admin/projects/${id}`)
}

export function createProject(input: ProjectCreateInput): Promise<ProjectItem> {
  return request<ProjectItem>('/admin/projects', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateProject(id: number, input: ProjectUpdateInput): Promise<ProjectItem> {
  return request<ProjectItem>(`/admin/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export function deleteProject(id: number): Promise<void> {
  return request<void>(`/admin/projects/${id}`, {
    method: 'DELETE',
  })
}
