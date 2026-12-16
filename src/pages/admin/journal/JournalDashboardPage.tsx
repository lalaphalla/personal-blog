import { useMemo, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import FormControl from '@mui/material/FormControl'
import Grid from '@mui/material/Grid'
import InputLabel from '@mui/material/InputLabel'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import {
  useJournalDashboard,
  useJournalMemories,
  useJournalPrompts,
} from '../../../hooks/useJournalQueries'
import { journalImageUrl } from '../../../services/journalApi'
import { MOODS, getLocalTodayDateString } from '../../../utils/journal'

const CURRENT_YEAR = new Date().getFullYear()
const YEAR_OPTIONS = Array.from({ length: 5 }, (_, i) => CURRENT_YEAR - i)

function buildYearWeeks(year: number): Array<Array<{ dateStr: string; inYear: boolean }>> {
  const jan1 = new Date(year, 0, 1)
  const dec31 = new Date(year, 11, 31)
  const start = new Date(jan1)
  start.setDate(jan1.getDate() - jan1.getDay()) // Sunday

  const weeks: Array<Array<{ dateStr: string; inYear: boolean }>> = []
  const cursor = new Date(start)

  while (cursor <= dec31 || weeks.length === 0) {
    const week: Array<{ dateStr: string; inYear: boolean }> = []
    for (let d = 0; d < 7; d++) {
      const y = cursor.getFullYear()
      const m = String(cursor.getMonth() + 1).padStart(2, '0')
      const day = String(cursor.getDate()).padStart(2, '0')
      week.push({
        dateStr: `${y}-${m}-${day}`,
        inYear: y === year,
      })
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
    if (cursor > dec31 && cursor.getDay() === 0) break
  }

  return weeks
}

export default function JournalDashboardPage() {
  const todayStr = getLocalTodayDateString()
  const [year, setYear] = useState(CURRENT_YEAR)

  const dashQuery = useJournalDashboard(year)
  const memoriesQuery = useJournalMemories(todayStr)
  const promptsQuery = useJournalPrompts()

  const data = dashQuery.data
  const weeks = useMemo(() => buildYearWeeks(year), [year])

  const heatmapMap = useMemo(() => {
    const map = new Map<string, { count: number; mood: string | null }>()
    for (const item of data?.heatmap ?? []) {
      map.set(item.date, { count: item.count, mood: item.mood })
    }
    return map
  }, [data?.heatmap])

  const totalMoodLogs = useMemo(() => {
    if (!data) return 0
    return Object.values(data.mood_counts).reduce((a, b) => a + b, 0)
  }, [data])

  const firstMemory = memoriesQuery.data?.groups?.[0]
  const firstPrompt = promptsQuery.data?.find((p) => p.is_active) ?? promptsQuery.data?.[0]

  return (
    <Stack spacing={3} sx={{ width: '100%' }}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: -0.5 }}>
            Journal Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Streaks, yearly writing heatmap, mood trends, and memories.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 110 }}>
            <InputLabel>Year</InputLabel>
            <Select
              label="Year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {YEAR_OPTIONS.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            component={RouterLink}
            to="/admin/journal/new"
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Write Today
          </Button>
        </Stack>
      </Stack>

      {dashQuery.isPending ? (
        <Stack sx={{ py: 10, alignItems: 'center' }}>
          <CircularProgress />
        </Stack>
      ) : !data ? null : (
        <>
          {/* KPI Summary Row */}
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, sm: 3 }}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Current Streak
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                    {data.current_streak}d
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Best: {data.longest_streak}d
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Entries ({year})
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                    {data.entries_this_year}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {data.entries_this_month} this month
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Total Words
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                    {data.total_words.toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ~{data.avg_words} words / entry
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    All-Time Entries
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                    {data.total_entries}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Year-at-a-Glance Heatmap */}
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1.5 }}>
                {year} Writing Activity
              </Typography>
              <Box sx={{ overflowX: 'auto', pb: 1 }}>
                <Stack direction="row" spacing={0.5} sx={{ minWidth: 'max-content' }}>
                  {weeks.map((week, wIdx) => (
                    <Stack key={wIdx} spacing={0.5}>
                      {week.map((cell) => {
                        if (!cell.inYear) {
                          return <Box key={cell.dateStr} sx={{ width: 12, height: 12 }} />
                        }
                        const info = heatmapMap.get(cell.dateStr)
                        const count = info?.count ?? 0
                        const bg =
                          count === 0
                            ? 'action.hover'
                            : count === 1
                              ? 'success.light'
                              : 'success.main'
                        return (
                          <Tooltip
                            key={cell.dateStr}
                            title={`${cell.dateStr}: ${count} ${count === 1 ? 'entry' : 'entries'}`}
                          >
                            <Box
                              component={RouterLink}
                              to={`/admin/journal/day/${cell.dateStr}`}
                              sx={{
                                width: 12,
                                height: 12,
                                borderRadius: 0.5,
                                bgcolor: bg,
                                display: 'block',
                                opacity: count === 0 ? 0.65 : 1,
                                '&:hover': { outline: '1.5px solid', outlineColor: 'primary.main' },
                              }}
                            />
                          </Tooltip>
                        )
                      })}
                    </Stack>
                  ))}
                </Stack>
              </Box>
            </CardContent>
          </Card>

          {/* Mood Breakdown & Top Tags */}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 1.5 }}>
                    Mood Breakdown ({year})
                  </Typography>
                  {totalMoodLogs === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      No mood tags logged in {year} yet.
                    </Typography>
                  ) : (
                    <Stack spacing={1.5}>
                      {MOODS.map((m) => {
                        const cnt = data.mood_counts[m.value] ?? 0
                        const pct = Math.round((cnt / totalMoodLogs) * 100)
                        return (
                          <Box key={m.value}>
                            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="body2">
                                {m.emoji} {m.label}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {cnt} ({pct}%)
                              </Typography>
                            </Stack>
                            <LinearProgress
                              variant="determinate"
                              value={pct}
                              sx={{
                                height: 7,
                                borderRadius: 3,
                                bgcolor: 'action.hover',
                                '& .MuiLinearProgress-bar': { bgcolor: m.color, borderRadius: 3 },
                              }}
                            />
                          </Box>
                        )
                      })}
                    </Stack>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 1.5 }}>
                    Top Tags &amp; Reflection
                  </Typography>

                  {data.top_tags.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Add tags to your journal entries to see recurring themes.
                    </Typography>
                  ) : (
                    <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75, mb: 2.5 }}>
                      {data.top_tags.map((t) => (
                        <Chip
                          key={t.tag}
                          label={`#${t.tag} (${t.count})`}
                          size="small"
                          variant="outlined"
                          component={RouterLink}
                          to={`/admin/journal/search?tag=${encodeURIComponent(t.tag)}`}
                          clickable
                        />
                      ))}
                    </Stack>
                  )}

                  {firstMemory && firstMemory.entries[0] && (
                    <Box
                      component={RouterLink}
                      to={`/admin/journal/${firstMemory.entries[0].id}`}
                      sx={{
                        display: 'block',
                        p: 1.5,
                        borderRadius: 1.5,
                        border: 1,
                        borderColor: 'divider',
                        textDecoration: 'none',
                        color: 'inherit',
                        mb: 1.5,
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                        Memory · {firstMemory.label}
                      </Typography>
                      <Typography variant="subtitle2" noWrap>
                        {firstMemory.entries[0].title || 'Untitled entry'}
                      </Typography>
                    </Box>
                  )}

                  {firstPrompt && (
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: 1.5,
                        bgcolor: 'action.hover',
                      }}
                    >
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                        Writing Prompt
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 0.25 }}>
                        {firstPrompt.text}
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Recent Photos Strip */}
          {data.recent_photos.length > 0 && (
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ mb: 1.5 }}>
                  Recent Journal Photos
                </Typography>
                <Grid container spacing={1.5}>
                  {data.recent_photos.map((photo, idx) => (
                    <Grid key={`${photo.entry_id}-${idx}`} size={{ xs: 4, sm: 3, md: 1.5 }}>
                      <Box
                        component={RouterLink}
                        to={`/admin/journal/${photo.entry_id}`}
                        sx={{
                          display: 'block',
                          aspectRatio: '1 / 1',
                          borderRadius: 1.5,
                          overflow: 'hidden',
                          border: 1,
                          borderColor: 'divider',
                        }}
                      >
                        <Box
                          component="img"
                          src={journalImageUrl(photo.thumbnail_url || photo.url)}
                          alt={photo.entry_title}
                          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </Stack>
  )
}
