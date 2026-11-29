import { request } from './http'

export type TimerMode = 'pomodoro' | 'custom' | 'stopwatch'

export interface FocusSessionItem {
  id: number
  label: string | null
  category: string
  mode: TimerMode
  duration_seconds: number
  planned_seconds: number | null
  session_date: string
  completed_at: string
}

export interface FocusSummary {
  today_minutes: number
  today_sessions: number
  week_minutes: number
  week_sessions: number
  total_sessions: number
  streak_days: number
}

export interface FocusSessionListOut {
  summary: FocusSummary
  items: FocusSessionItem[]
}

export interface FocusSessionCreateInput {
  label?: string | null
  category?: string
  mode: TimerMode
  duration_seconds: number
  planned_seconds?: number | null
  session_date?: string | null
}

export function listFocusSessions(limit = 30): Promise<FocusSessionListOut> {
  return request<FocusSessionListOut>(`/admin/timer/sessions?limit=${limit}`)
}

export function createFocusSession(input: FocusSessionCreateInput): Promise<FocusSessionItem> {
  return request<FocusSessionItem>('/admin/timer/sessions', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function deleteFocusSession(id: number): Promise<void> {
  return request<void>(`/admin/timer/sessions/${id}`, {
    method: 'DELETE',
  })
}
