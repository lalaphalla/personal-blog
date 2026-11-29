import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import { ArrowLeftIcon } from '../../../components/DocIcons'
import { projectKeys, useProjectDetail } from '../../../hooks/useProjectQueries'
import { useTaskMutations } from '../../../hooks/useTaskQueries'

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const projectId = Number(id)
  const qc = useQueryClient()
  const [newTaskTitle, setNewTaskTitle] = useState('')

  const detailQuery = useProjectDetail(projectId)
  const taskMutations = useTaskMutations()

  const project = detailQuery.data

  const refreshDetail = () => {
    qc.invalidateQueries({ queryKey: projectKeys.detail(projectId) })
    qc.invalidateQueries({ queryKey: projectKeys.all })
  }

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!project || !newTaskTitle.trim()) return
    taskMutations.create.mutate(
      {
        title: newTaskTitle.trim(),
        project: project.name,
        priority: 'medium',
      },
      {
        onSuccess: () => {
          setNewTaskTitle('')
          refreshDetail()
        },
      },
    )
  }

  const handleToggleTask = (taskId: number) => {
    taskMutations.toggle.mutate(taskId, {
      onSuccess: refreshDetail,
    })
  }

  if (detailQuery.isPending) {
    return (
      <Stack sx={{ py: 10, alignItems: 'center' }}>
        <CircularProgress />
      </Stack>
    )
  }

  if (!project) {
    return (
      <Stack spacing={2}>
        <Button component={RouterLink} to="/admin/projects" startIcon={<ArrowLeftIcon />}>
          Back to Projects
        </Button>
        <Typography color="text.secondary">Project not found.</Typography>
      </Stack>
    )
  }

  const linkTag = project.tag || project.name.toLowerCase()

  return (
    <Stack spacing={3}>
      <Box>
        <Button
          size="small"
          component={RouterLink}
          to="/admin/projects"
          startIcon={<ArrowLeftIcon />}
          sx={{ textTransform: 'none', color: 'text.secondary', px: 0 }}
        >
          Back to Projects
        </Button>
      </Box>

      {/* Project Header */}
      <Card variant="outlined">
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Box>
              <Stack direction="row" spacing={1} sx={{ mb: 1, flexWrap: 'wrap', gap: 0.5 }}>
                <Chip label={project.status} size="small" color="primary" variant="outlined" />
                <Chip label={`#${linkTag}`} size="small" variant="outlined" />
                {project.target_date && (
                  <Chip label={`Due ${project.target_date}`} size="small" variant="outlined" />
                )}
              </Stack>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                {project.name}
              </Typography>
              {project.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {project.description}
                </Typography>
              )}
            </Box>

            <Stack direction="row" spacing={1}>
              {project.repo_url && (
                <Button
                  size="small"
                  variant="outlined"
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
                  variant="outlined"
                  endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                  href={project.live_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Live
                </Button>
              )}
            </Stack>
          </Stack>

          <Box sx={{ mt: 2 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                {project.tasks_done}/{project.tasks_total} tasks completed
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                {project.progress}%
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={project.progress}
              sx={{ height: 8, borderRadius: 4 }}
            />
          </Box>
        </CardContent>
      </Card>

      {/* Tasks & Linked Notes */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Typography variant="h6">Tasks ({project.tasks_open} open)</Typography>
                <Button size="small" component={RouterLink} to="/admin/tasks">
                  All tasks
                </Button>
              </Stack>

              <Box component="form" onSubmit={handleAddTask} sx={{ mb: 2 }}>
                <Stack direction="row" spacing={1}>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder={`Add task to ${project.name}…`}
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    size="small"
                    startIcon={<AddIcon />}
                    disabled={!newTaskTitle.trim() || taskMutations.create.isPending}
                  >
                    Add
                  </Button>
                </Stack>
              </Box>

              {project.tasks.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No tasks linked to &ldquo;{project.name}&rdquo; yet.
                </Typography>
              ) : (
                <Stack divider={<Divider flexItem />} spacing={0.5}>
                  {project.tasks.map((task) => (
                    <Stack key={task.id} direction="row" spacing={1} sx={{ alignItems: 'center', py: 0.5 }}>
                      <Checkbox
                        size="small"
                        checked={task.is_completed}
                        disabled={taskMutations.toggle.isPending}
                        onChange={() => handleToggleTask(task.id)}
                        sx={{ p: 0.5 }}
                      />
                      <Typography
                        variant="body2"
                        sx={{
                          flex: 1,
                          textDecoration: task.is_completed ? 'line-through' : 'none',
                          color: task.is_completed ? 'text.secondary' : 'text.primary',
                        }}
                      >
                        {task.title}
                      </Typography>
                      {task.due_date && (
                        <Typography variant="caption" color="text.secondary">
                          {task.due_date}
                        </Typography>
                      )}
                    </Stack>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Typography variant="h6">Linked Notes ({project.notes.length})</Typography>
                <Button size="small" component={RouterLink} to="/admin/notes/new">
                  New note
                </Button>
              </Stack>

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                Showing notes tagged with <strong>#{linkTag}</strong>
              </Typography>

              {project.notes.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No notes tagged with #{linkTag} yet. Tag any note with #{linkTag} to link it here.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {project.notes.map((note) => (
                    <Box
                      key={note.id}
                      component={RouterLink}
                      to={`/admin/notes/${note.id}`}
                      sx={{
                        display: 'block',
                        p: 1.25,
                        borderRadius: 1,
                        border: 1,
                        borderColor: 'divider',
                        textDecoration: 'none',
                        color: 'inherit',
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      <Typography variant="subtitle2" noWrap>
                        {note.title || 'Untitled note'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {note.tags.map((t) => `#${t}`).join(' ')}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  )
}
