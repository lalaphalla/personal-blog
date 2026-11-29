import { useRef, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import { useDrawingMutations, useDrawings } from '../../../hooks/useDrawingQueries'
import type { ExcalidrawData } from '../../../services/drawingApi'

export default function DrawingsListPage() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const drawingsQuery = useDrawings(q.trim() || undefined)
  const mutations = useDrawingMutations()

  const items = drawingsQuery.data ?? []

  const handleCreateNew = () => {
    mutations.create.mutate(
      {
        title: 'Untitled Drawing',
        tags: [],
        data: { type: 'excalidraw', version: 2, elements: [], appState: {}, files: {} },
      },
      {
        onSuccess: (created) => navigate(`/admin/drawings/${created.id}`),
      },
    )
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as ExcalidrawData
      const title = file.name.replace(/\.excalidraw$/i, '').trim() || 'Imported Drawing'
      mutations.create.mutate(
        { title, tags: ['imported'], data: parsed },
        {
          onSuccess: (created) => navigate(`/admin/drawings/${created.id}`),
        },
      )
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Excalidraw Boards
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Sketch architecture diagrams, flowcharts, and import `.excalidraw` files.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".excalidraw,.json"
            onChange={handleImportFile}
            style={{ display: 'none' }}
          />
          <Button
            variant="outlined"
            startIcon={<UploadFileIcon />}
            onClick={() => fileInputRef.current?.click()}
            disabled={mutations.create.isPending}
          >
            Import .excalidraw
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreateNew}
            disabled={mutations.create.isPending}
          >
            New Board
          </Button>
        </Stack>
      </Stack>

      <TextField
        size="small"
        placeholder="Search drawings by title or tag…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        sx={{ maxWidth: 420 }}
      />

      {drawingsQuery.isPending ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <Card variant="outlined">
          <CardContent sx={{ py: 5, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              No Excalidraw boards yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Create a new whiteboard or import an existing `.excalidraw` file.
            </Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreateNew}>
              Create your first board
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {items.map((item) => (
            <Grid key={item.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent>
                  <Stack
                    direction="row"
                    sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}
                  >
                    <Typography
                      variant="h6"
                      component={RouterLink}
                      to={`/admin/drawings/${item.id}`}
                      sx={{
                        fontWeight: 700,
                        color: 'inherit',
                        textDecoration: 'none',
                        '&:hover': { textDecoration: 'underline' },
                      }}
                    >
                      {item.title}
                    </Typography>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => mutations.remove.mutate(item.id)}
                      disabled={mutations.remove.isPending}
                      aria-label={`Delete ${item.title}`}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Stack>

                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                    {item.elements_count} elements · Updated{' '}
                    {new Date(item.updated_at).toLocaleDateString()}
                  </Typography>

                  {item.tags.length > 0 && (
                    <Stack direction="row" spacing={0.5} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 0.5 }}>
                      {item.tags.map((t) => (
                        <Chip key={t} label={`#${t}`} size="small" variant="outlined" />
                      ))}
                    </Stack>
                  )}

                  <Button
                    size="small"
                    variant="outlined"
                    component={RouterLink}
                    to={`/admin/drawings/${item.id}`}
                    sx={{ mt: 2 }}
                  >
                    Open Board
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Stack>
  )
}
