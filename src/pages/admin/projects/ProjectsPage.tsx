import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControl from '@mui/material/FormControl'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import InputLabel from '@mui/material/InputLabel'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import { useProjectMutations, useProjects } from '../../../hooks/useProjectQueries'
import type {
  ProjectColor,
  ProjectItem,
  ProjectStatus,
} from '../../../services/projectApi'

const COLORS: Array<{ value: ProjectColor; label: string }> = [
  { value: 'primary', label: 'Blue' },
  { value: 'success', label: 'Green' },
  { value: 'warning', label: 'Amber' },
  { value: 'error', label: 'Red' },
  { value: 'info', label: 'Cyan' },
  { value: 'purple', label: 'Purple' },
]

function getColorHex(color: ProjectColor): string {
  switch (color) {
    case 'success':
      return '#2e7d32'
    case 'warning':
      return '#ed6c02'
    case 'error':
      return '#d32f2f'
    case 'info':
      return '#0288d1'
    case 'purple':
      return '#7b1fa2'
    default:
      return '#1976d2'
  }
}

interface ProjectFormState {
  name: string
  description: string
  status: ProjectStatus
  color: ProjectColor
  tag: string
  repo_url: string
  live_url: string
  target_date: string
}

const EMPTY_FORM: ProjectFormState = {
  name: '',
  description: '',
  status: 'active',
  color: 'primary',
  tag: '',
  repo_url: '',
  live_url: '',
  target_date: '',
}

export default function ProjectsPage() {
  const [statusTab, setStatusTab] = useState<ProjectStatus | 'all'>('active')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectItem | null>(null)
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM)

  const projectsQuery = useProjects(statusTab)
  const mutations = useProjectMutations()

  const summary = projectsQuery.data?.summary
  const items = projectsQuery.data?.items ?? []

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (project: ProjectItem) => {
    setEditing(project)
    setForm({
      name: project.name,
      description: project.description ?? '',
      status: project.status,
      color: project.color,
      tag: project.tag ?? '',
      repo_url: project.repo_url ?? '',
      live_url: project.live_url ?? '',
      target_date: project.target_date ?? '',
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.name.trim()) return

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      status: form.status,
      color: form.color,
      tag: form.tag.trim().replace(/^#/, '') || null,
      repo_url: form.repo_url.trim() || null,
      live_url: form.live_url.trim() || null,
      target_date: form.target_date || null,
    }

    if (editing) {
      mutations.update.mutate(
        { id: editing.id, input: payload },
        { onSuccess: () => setDialogOpen(false) },
      )
    } else {
      mutations.create.mutate(payload, {
        onSuccess: () => setDialogOpen(false),
      })
    }
  }

  return (
    <Stack spacing={3}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Projects Hub
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Connect your Tasks and tagged Notes into focused project workspaces.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          New Project
        </Button>
      </Stack>

      {/* Summary KPIs */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Active
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                {summary?.active ?? 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Ideas
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                {summary?.idea ?? 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Paused
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                {summary?.paused ?? 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Done
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                {summary?.done ?? 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filter Tabs */}
      <Tabs
        value={statusTab}
        onChange={(_, val: ProjectStatus | 'all') => setStatusTab(val)}
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab label={`Active (${summary?.active ?? 0})`} value="active" />
        <Tab label={`Ideas (${summary?.idea ?? 0})`} value="idea" />
        <Tab label={`Paused (${summary?.paused ?? 0})`} value="paused" />
        <Tab label={`Done (${summary?.done ?? 0})`} value="done" />
        <Tab label={`All (${summary?.total ?? 0})`} value="all" />
      </Tabs>

      {/* Projects Grid */}
      {projectsQuery.isPending ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <Card variant="outlined">
          <CardContent sx={{ py: 5, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              No projects in this view
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Create a project to automatically group matching Tasks and tagged Notes.
            </Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
              Create your first project
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {items.map((project) => {
            const accent = getColorHex(project.color)
            return (
              <Grid key={project.id} size={{ xs: 12, md: 6 }}>
                <Card
                  variant="outlined"
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    borderTop: `3px solid ${accent}`,
                  }}
                >
                  <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Stack
                      direction="row"
                      sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.5, mb: 0.75 }}>
                          <Chip label={project.status} size="small" variant="outlined" />
                          {project.tag && (
                            <Chip label={`#${project.tag}`} size="small" color="primary" variant="outlined" />
                          )}
                          {project.target_date && (
                            <Chip label={`Due ${project.target_date}`} size="small" variant="outlined" />
                          )}
                        </Stack>
                        <Typography
                          variant="h6"
                          component={RouterLink}
                          to={`/admin/projects/${project.id}`}
                          sx={{
                            fontWeight: 700,
                            color: 'inherit',
                            textDecoration: 'none',
                            '&:hover': { textDecoration: 'underline' },
                          }}
                        >
                          {project.name}
                        </Typography>
                        {project.description && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {project.description}
                          </Typography>
                        )}
                      </Box>

                      <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0 }}>
                        <IconButton size="small" onClick={() => openEdit(project)} aria-label="Edit project">
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => mutations.remove.mutate(project.id)}
                          disabled={mutations.remove.isPending}
                          aria-label="Delete project"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>

                    <Box>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="caption" color="text.secondary">
                          {project.tasks_done}/{project.tasks_total} tasks · {project.notes_count} notes
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>
                          {project.progress}%
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={project.progress}
                        sx={{
                          height: 7,
                          borderRadius: 4,
                          bgcolor: 'action.hover',
                          '& .MuiLinearProgress-bar': { bgcolor: accent, borderRadius: 4 },
                        }}
                      />
                    </Box>

                    <Stack direction="row" spacing={1} sx={{ mt: 'auto', pt: 0.5, flexWrap: 'wrap', gap: 1 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        component={RouterLink}
                        to={`/admin/projects/${project.id}`}
                      >
                        Open Hub
                      </Button>
                      {project.repo_url && (
                        <Button
                          size="small"
                          endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                          href={project.repo_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Repo
                        </Button>
                      )}
                      {project.live_url && (
                        <Button
                          size="small"
                          endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                          href={project.live_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Live
                        </Button>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            )
          })}
        </Grid>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit Project' : 'New Project'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Project Name"
              required
              fullWidth
              autoFocus
              placeholder="e.g. Muni OS"
              helperText="Tasks with this project name will automatically appear in this hub."
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              minRows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
            <Grid container spacing={2}>
              <Grid size={{ xs: 4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    label="Status"
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as ProjectStatus }))
                    }
                  >
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="idea">Idea</MenuItem>
                    <MenuItem value="paused">Paused</MenuItem>
                    <MenuItem value="done">Done</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Color</InputLabel>
                  <Select
                    label="Color"
                    value={form.color}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, color: e.target.value as ProjectColor }))
                    }
                  >
                    {COLORS.map((c) => (
                      <MenuItem key={c.value} value={c.value}>
                        {c.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 4 }}>
                <TextField
                  label="Note Tag"
                  size="small"
                  fullWidth
                  placeholder="muni"
                  value={form.tag}
                  onChange={(e) => setForm((f) => ({ ...f, tag: e.target.value }))}
                />
              </Grid>
            </Grid>
            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}>
                <TextField
                  label="Repo URL"
                  size="small"
                  fullWidth
                  placeholder="https://github.com/..."
                  value={form.repo_url}
                  onChange={(e) => setForm((f) => ({ ...f, repo_url: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  label="Live URL"
                  size="small"
                  fullWidth
                  placeholder="https://..."
                  value={form.live_url}
                  onChange={(e) => setForm((f) => ({ ...f, live_url: e.target.value }))}
                />
              </Grid>
            </Grid>
            <TextField
              label="Target Date"
              type="date"
              size="small"
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
              value={form.target_date}
              onChange={(e) => setForm((f) => ({ ...f, target_date: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={!form.name.trim() || mutations.create.isPending || mutations.update.isPending}
          >
            {editing ? 'Save' : 'Create Project'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
