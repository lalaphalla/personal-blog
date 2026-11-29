import { useEffect, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import InputLabel from '@mui/material/InputLabel'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import CheckIcon from '@mui/icons-material/Check'
import DeleteIcon from '@mui/icons-material/Delete'
import PauseIcon from '@mui/icons-material/Pause'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import ReplayIcon from '@mui/icons-material/Replay'
import { useFocusSessions, useTimerMutations } from '../../../hooks/useTimerQueries'
import type { TimerMode } from '../../../services/timerApi'
import { getLocalTodayDateString } from '../../../utils/journal'

const PRESETS: Array<{
  id: string
  label: string
  minutes: number
  mode: TimerMode
  defaultCategory: string
}> = [
  { id: 'pomodoro-25', label: '25m Focus', minutes: 25, mode: 'pomodoro', defaultCategory: 'Focus' },
  { id: 'deep-50', label: '50m Deep Work', minutes: 50, mode: 'pomodoro', defaultCategory: 'Coding' },
  { id: 'break-5', label: '5m Short Break', minutes: 5, mode: 'pomodoro', defaultCategory: 'Break' },
  { id: 'break-15', label: '15m Long Break', minutes: 15, mode: 'pomodoro', defaultCategory: 'Break' },
]

const CATEGORIES = ['Focus', 'Coding', 'Study', 'Writing', 'Reading', 'Break', 'General']

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function formatDurationHuman(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  if (mins === 0) return `${secs}s`
  if (secs === 0) return `${mins}m`
  return `${mins}m ${secs}s`
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(660, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.65)
  } catch {
    // ignore audio autoplay restrictions
  }
}

export default function TimerPage() {
  const [mode, setMode] = useState<TimerMode>('pomodoro')
  const [plannedSeconds, setPlannedSeconds] = useState(25 * 60)
  const [customMinutes, setCustomMinutes] = useState('30')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)

  const [label, setLabel] = useState('')
  const [category, setCategory] = useState('Focus')

  const sessionsQuery = useFocusSessions(30)
  const mutations = useTimerMutations()

  const summary = sessionsQuery.data?.summary
  const items = sessionsQuery.data?.items ?? []

  // Keep latest values in refs for interval completion callback
  const stateRef = useRef({
    mode,
    plannedSeconds,
    label,
    category,
    soundEnabled,
  })
  useEffect(() => {
    stateRef.current = { mode, plannedSeconds, label, category, soundEnabled }
  }, [mode, plannedSeconds, label, category, soundEnabled])

  const logSessionRef = useRef((seconds: number) => {
    if (seconds <= 0) return
    const cur = stateRef.current
    mutations.create.mutate({
      label: cur.label.trim() || null,
      category: cur.category,
      mode: cur.mode,
      duration_seconds: seconds,
      planned_seconds: cur.mode === 'stopwatch' ? null : cur.plannedSeconds,
      session_date: getLocalTodayDateString(),
    })
  })

  useEffect(() => {
    logSessionRef.current = (seconds: number) => {
      if (seconds <= 0) return
      const cur = stateRef.current
      mutations.create.mutate({
        label: cur.label.trim() || null,
        category: cur.category,
        mode: cur.mode,
        duration_seconds: seconds,
        planned_seconds: cur.mode === 'stopwatch' ? null : cur.plannedSeconds,
        session_date: getLocalTodayDateString(),
      })
    }
  }, [mutations.create])

  // Main 1-second timer tick
  useEffect(() => {
    if (!isRunning) return

    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1
        const cur = stateRef.current
        if (cur.mode !== 'stopwatch' && next >= cur.plannedSeconds) {
          setIsRunning(false)
          if (cur.soundEnabled) playChime()
          logSessionRef.current(cur.plannedSeconds)
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('Muni Focus Timer', {
              body: `${cur.category} session complete (${Math.round(cur.plannedSeconds / 60)}m)`,
            })
          }
          return 0
        }
        return next
      })
    }, 1000)

    return () => window.clearInterval(id)
  }, [isRunning])

  const displaySeconds =
    mode === 'stopwatch' ? elapsedSeconds : Math.max(0, plannedSeconds - elapsedSeconds)

  // Live countdown in browser tab title
  useEffect(() => {
    if (isRunning || elapsedSeconds > 0) {
      document.title = `${formatClock(displaySeconds)} — Muni`
    } else {
      document.title = 'Muni'
    }
    return () => {
      document.title = 'Muni'
    }
  }, [isRunning, elapsedSeconds, displaySeconds])

  const selectPreset = (minutes: number, presetMode: TimerMode, defaultCategory: string) => {
    setIsRunning(false)
    setElapsedSeconds(0)
    setMode(presetMode)
    setPlannedSeconds(minutes * 60)
    setCategory(defaultCategory)
  }

  const selectStopwatch = () => {
    setIsRunning(false)
    setElapsedSeconds(0)
    setMode('stopwatch')
  }

  const applyCustomMinutes = () => {
    const mins = Math.max(1, Math.min(240, Number(customMinutes) || 25))
    setIsRunning(false)
    setElapsedSeconds(0)
    setMode('custom')
    setPlannedSeconds(mins * 60)
  }

  const handleCompleteEarly = () => {
    if (elapsedSeconds < 5) return
    setIsRunning(false)
    logSessionRef.current(elapsedSeconds)
    setElapsedSeconds(0)
  }

  const progressPercent =
    mode === 'stopwatch' || plannedSeconds <= 0
      ? 0
      : Math.min(100, Math.round((elapsedSeconds / plannedSeconds) * 100))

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
            Focus Timer
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Pomodoro, deep work, and stopwatch sessions logged to your daily stats.
          </Typography>
        </Box>
        <FormControlLabel
          control={
            <Switch
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              size="small"
            />
          }
          label="Completion chime"
        />
      </Stack>

      {/* KPI Summary Row */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Focused Today
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                {summary?.today_minutes ?? 0}m
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {summary?.today_sessions ?? 0} sessions
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Last 7 Days
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                {summary?.week_minutes ?? 0}m
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {summary?.week_sessions ?? 0} sessions
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Focus Streak
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                {summary?.streak_days ?? 0}d
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Total Sessions
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                {summary?.total_sessions ?? 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        {/* Main Timer Card */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              {/* Presets */}
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                {PRESETS.map((p) => {
                  const active = mode === p.mode && plannedSeconds === p.minutes * 60
                  return (
                    <Chip
                      key={p.id}
                      label={p.label}
                      color={active ? 'primary' : 'default'}
                      variant={active ? 'filled' : 'outlined'}
                      onClick={() => selectPreset(p.minutes, p.mode, p.defaultCategory)}
                    />
                  )
                })}
                <Chip
                  label="Stopwatch"
                  color={mode === 'stopwatch' ? 'primary' : 'default'}
                  variant={mode === 'stopwatch' ? 'filled' : 'outlined'}
                  onClick={selectStopwatch}
                />
              </Stack>

              {/* Custom Duration */}
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <TextField
                  label="Custom (min)"
                  type="number"
                  size="small"
                  sx={{ width: 130 }}
                  slotProps={{ htmlInput: { min: 1, max: 240 } }}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                />
                <Button size="small" variant="outlined" onClick={applyCustomMinutes}>
                  Set
                </Button>
              </Stack>

              {/* Clock Display */}
              <Box sx={{ textAlign: 'center', py: 3 }}>
                <Typography
                  variant="h1"
                  sx={{
                    fontWeight: 800,
                    fontSize: { xs: '3.75rem', sm: '5rem' },
                    fontVariantNumeric: 'tabular-nums',
                    letterSpacing: '-0.02em',
                  }}
                >
                  {formatClock(displaySeconds)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {mode === 'stopwatch'
                    ? 'Count-up stopwatch'
                    : `${Math.round(plannedSeconds / 60)} min ${category} session`}
                </Typography>
                {mode !== 'stopwatch' && (
                  <LinearProgress
                    variant="determinate"
                    value={progressPercent}
                    sx={{ mt: 2, height: 8, borderRadius: 4 }}
                  />
                )}
              </Box>

              {/* Session Tagging */}
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <TextField
                    label="What are you working on?"
                    size="small"
                    fullWidth
                    placeholder="e.g. Finish API docs, HSK 4 vocab…"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Category</InputLabel>
                    <Select
                      label="Category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {CATEGORIES.map((c) => (
                        <MenuItem key={c} value={c}>
                          {c}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              {/* Controls */}
              <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={isRunning ? <PauseIcon /> : <PlayArrowIcon />}
                  onClick={() => setIsRunning((r) => !r)}
                >
                  {isRunning ? 'Pause' : elapsedSeconds > 0 ? 'Resume' : 'Start'}
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  startIcon={<ReplayIcon />}
                  disabled={elapsedSeconds === 0 && !isRunning}
                  onClick={() => {
                    setIsRunning(false)
                    setElapsedSeconds(0)
                  }}
                >
                  Reset
                </Button>
                <Button
                  variant="outlined"
                  color="success"
                  size="large"
                  startIcon={<CheckIcon />}
                  disabled={elapsedSeconds < 5 || mutations.create.isPending}
                  onClick={handleCompleteEarly}
                >
                  Complete &amp; Log
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Sessions Log */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1.5 }}>
                Recent Sessions
              </Typography>
              {sessionsQuery.isPending ? (
                <CircularProgress size={24} />
              ) : items.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                  No sessions logged yet. Start a timer to build your focus streak!
                </Typography>
              ) : (
                <Stack divider={<Divider flexItem />} spacing={0.5} sx={{ maxHeight: 420, overflowY: 'auto' }}>
                  {items.map((item) => (
                    <Stack
                      key={item.id}
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: 'center', py: 1 }}
                    >
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                            {item.label || item.category}
                          </Typography>
                          <Chip label={item.category} size="small" variant="outlined" />
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {item.session_date} · {formatDurationHuman(item.duration_seconds)}
                        </Typography>
                      </Box>
                      <IconButton
                        size="small"
                        color="error"
                        disabled={mutations.remove.isPending}
                        onClick={() => mutations.remove.mutate(item.id)}
                        aria-label="Delete session"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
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
