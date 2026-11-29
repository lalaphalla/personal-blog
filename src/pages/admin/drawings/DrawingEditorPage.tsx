import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router'
import { Excalidraw } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import FormControlLabel from '@mui/material/FormControlLabel'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import DownloadIcon from '@mui/icons-material/Download'
import SaveIcon from '@mui/icons-material/Save'
import { ArrowLeftIcon } from '../../../components/DocIcons'
import { useDrawingDetail, useDrawingMutations } from '../../../hooks/useDrawingQueries'
import type { ExcalidrawData } from '../../../services/drawingApi'

export default function DrawingEditorPage() {
  const { id } = useParams<{ id: string }>()
  const drawingId = Number(id)
  const { mode, systemMode } = useColorScheme()
  const resolvedMode = mode === 'system' ? systemMode : mode

  const detailQuery = useDrawingDetail(drawingId)
  const mutations = useDrawingMutations()
  const drawing = detailQuery.data

  const [titleOverride, setTitleOverride] = useState<string | null>(null)
  const [viewOnly, setViewOnly] = useState(false)
  const [saveLabel, setSaveLabel] = useState<'idle' | 'saving' | 'saved'>('idle')

  const latestDataRef = useRef<ExcalidrawData | null>(null)
  const saveTimerRef = useRef<number | null>(null)
  const updateRef = useRef(mutations.update.mutate)

  useEffect(() => {
    updateRef.current = mutations.update.mutate
  }, [mutations.update.mutate])

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current)
      }
    }
  }, [])

  if (detailQuery.isPending) {
    return (
      <Stack sx={{ py: 10, alignItems: 'center' }}>
        <CircularProgress />
      </Stack>
    )
  }

  if (!drawing) {
    return (
      <Stack spacing={2}>
        <Button component={RouterLink} to="/admin/drawings" startIcon={<ArrowLeftIcon />}>
          Back to Drawings
        </Button>
        <Typography color="text.secondary">Drawing not found.</Typography>
      </Stack>
    )
  }

  const effectiveTitle = titleOverride ?? drawing.title

  const flushSave = (nextTitle?: string) => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    setSaveLabel('saving')
    updateRef.current(
      {
        id: drawing.id,
        input: {
          title: (nextTitle ?? effectiveTitle).trim() || 'Untitled Drawing',
          data: latestDataRef.current ?? drawing.data,
        },
      },
      {
        onSuccess: () => setSaveLabel('saved'),
      },
    )
  }

  const handleSceneChange = (
    elements: readonly unknown[],
    appState: Record<string, unknown>,
    files: Record<string, unknown>,
  ) => {
    latestDataRef.current = {
      type: 'excalidraw',
      version: 2,
      elements: [...elements],
      appState: {
        viewBackgroundColor: appState.viewBackgroundColor,
        gridSize: appState.gridSize,
      },
      files,
    }
    setSaveLabel('idle')
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
    }
    saveTimerRef.current = window.setTimeout(() => {
      flushSave()
    }, 2000)
  }

  const handleExport = () => {
    const payload = latestDataRef.current ?? drawing.data
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${effectiveTitle.replace(/[\\/:*?"<>|]/g, '_') || 'drawing'}.excalidraw`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <Stack spacing={1.5} sx={{ height: 'calc(100vh - 110px)', minHeight: 520 }}>
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flex: 1, minWidth: 220 }}>
          <Button
            size="small"
            component={RouterLink}
            to="/admin/drawings"
            startIcon={<ArrowLeftIcon />}
            sx={{ textTransform: 'none', color: 'text.secondary' }}
          >
            Boards
          </Button>
          <TextField
            size="small"
            value={effectiveTitle}
            onChange={(e) => setTitleOverride(e.target.value)}
            onBlur={() => flushSave()}
            sx={{ minWidth: 220, maxWidth: 360 }}
          />
          {saveLabel === 'saving' && (
            <Typography variant="caption" color="text.secondary">
              Saving…
            </Typography>
          )}
          {saveLabel === 'saved' && (
            <Typography variant="caption" color="success.main">
              Saved
            </Typography>
          )}
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={viewOnly}
                onChange={(e) => setViewOnly(e.target.checked)}
              />
            }
            label={<Typography variant="caption">View only</Typography>}
          />
          <Button size="small" variant="outlined" startIcon={<DownloadIcon />} onClick={handleExport}>
            Export
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={() => flushSave()}
            disabled={mutations.update.isPending}
          >
            Save
          </Button>
        </Stack>
      </Stack>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <Excalidraw
          key={drawing.id}
          theme={resolvedMode === 'dark' ? 'dark' : 'light'}
          viewModeEnabled={viewOnly}
          initialData={{
            elements: (drawing.data?.elements ?? []) as never,
            appState: (drawing.data?.appState ?? {}) as never,
            files: (drawing.data?.files ?? {}) as never,
          }}
          onChange={(elements, appState, files) =>
            handleSceneChange(
              elements as readonly unknown[],
              appState as unknown as Record<string, unknown>,
              files as unknown as Record<string, unknown>,
            )
          }
        />
      </Box>
    </Stack>
  )
}
