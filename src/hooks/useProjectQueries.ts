import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
  type ProjectCreateInput,
  type ProjectStatus,
  type ProjectUpdateInput,
} from '../services/projectApi'

export const projectKeys = {
  all: ['projects'] as const,
  list: (status: ProjectStatus | 'all') => [...projectKeys.all, 'list', status] as const,
  detail: (id: number) => [...projectKeys.all, 'detail', id] as const,
}

export function useProjects(status: ProjectStatus | 'all' = 'all') {
  return useQuery({
    queryKey: projectKeys.list(status),
    queryFn: () => listProjects(status),
  })
}

export function useProjectDetail(id: number) {
  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: () => getProject(id),
    enabled: Number.isFinite(id) && id > 0,
  })
}

export function useProjectMutations() {
  const qc = useQueryClient()

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: projectKeys.all })
  }

  const create = useMutation({
    mutationFn: (input: ProjectCreateInput) => createProject(input),
    onSuccess: invalidate,
  })

  const update = useMutation({
    mutationFn: ({ id, input }: { id: number; input: ProjectUpdateInput }) =>
      updateProject(id, input),
    onSuccess: invalidate,
  })

  const remove = useMutation({
    mutationFn: (id: number) => deleteProject(id),
    onSuccess: invalidate,
  })

  return { create, update, remove }
}
