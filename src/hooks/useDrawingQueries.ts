import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createDrawing,
  deleteDrawing,
  getDrawing,
  listDrawings,
  updateDrawing,
  type ExcalidrawData,
} from '../services/drawingApi'

export const drawingKeys = {
  all: ['drawings'] as const,
  list: (q?: string) => [...drawingKeys.all, 'list', q ?? ''] as const,
  detail: (id: number) => [...drawingKeys.all, 'detail', id] as const,
}

export function useDrawings(q?: string) {
  return useQuery({
    queryKey: drawingKeys.list(q),
    queryFn: () => listDrawings(q),
  })
}

export function useDrawingDetail(id: number) {
  return useQuery({
    queryKey: drawingKeys.detail(id),
    queryFn: () => getDrawing(id),
    enabled: Number.isFinite(id) && id > 0,
  })
}

export function useDrawingMutations() {
  const qc = useQueryClient()
  const invalidate = () => qc.invalidateQueries({ queryKey: drawingKeys.all })

  const create = useMutation({
    mutationFn: (input: { title: string; tags?: string[]; data?: ExcalidrawData }) =>
      createDrawing(input),
    onSuccess: invalidate,
  })

  const update = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number
      input: Partial<{ title: string; tags: string[]; data: ExcalidrawData }>
    }) => updateDrawing(id, input),
    onSuccess: invalidate,
  })

  const remove = useMutation({
    mutationFn: (id: number) => deleteDrawing(id),
    onSuccess: invalidate,
  })

  return { create, update, remove }
}
