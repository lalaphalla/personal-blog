import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createFocusSession,
  deleteFocusSession,
  listFocusSessions,
  type FocusSessionCreateInput,
} from '../services/timerApi'

export const timerKeys = {
  all: ['timer'] as const,
  sessions: (limit = 30) => [...timerKeys.all, 'sessions', limit] as const,
}

export function useFocusSessions(limit = 30) {
  return useQuery({
    queryKey: timerKeys.sessions(limit),
    queryFn: () => listFocusSessions(limit),
  })
}

export function useTimerMutations() {
  const qc = useQueryClient()

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: timerKeys.all })
  }

  const create = useMutation({
    mutationFn: (input: FocusSessionCreateInput) => createFocusSession(input),
    onSuccess: invalidate,
  })

  const remove = useMutation({
    mutationFn: (id: number) => deleteFocusSession(id),
    onSuccess: invalidate,
  })

  return { create, remove }
}
