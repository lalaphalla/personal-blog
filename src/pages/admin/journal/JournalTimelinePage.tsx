import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { ClockIcon } from '../../../components/DocIcons'
import JournalEntryCard from '../../../components/journal/JournalEntryCard'
import EmptyState from '../../../components/notes/EmptyState'
import { useJournalList, useJournalMutations } from '../../../hooks/useJournalQueries'
import type { JournalEntrySummary, Mood } from '../../../services/journalApi'
import { MOODS } from '../../../utils/journal'

const CURRENT_YEAR = new Date().getFullYear()
const MIN_YEAR = 2000
const YEAR_OPTIONS = Array.from(
  { length: CURRENT_YEAR - MIN_YEAR + 1 },
  (_, i) => CURRENT_YEAR - i,
)
const MONTH_OPTIONS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
]

function buildDateRange(
  year: number | 'all',
  month: number | 'all',
): { start?: string; end?: string } {
  if (year === 'all') return {}
  if (month === 'all') {
    return { start: `${year}-01-01`, end: `${year}-12-31` }
  }
  const mm = String(month).padStart(2, '0')
  const lastDay = String(new Date(year, month, 0).getDate()).padStart(2, '0')
  return { start: `${year}-${mm}-01`, end: `${year}-${mm}-${lastDay}` }
}

export default function JournalTimelinePage() {
  const [selectedMood, setSelectedMood] = useState<Mood | undefined>(undefined)
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all')
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all')
  const [accumulatedItems, setAccumulatedItems] = useState<JournalEntrySummary[]>([])
  const [cursor, setCursor] = useState<string | null>(null)

  const { start, end } = buildDateRange(selectedYear, selectedMonth)

  const { data: timelineData, isPending, isError } = useJournalList({
    mood: selectedMood,
    start,
    end,
    cursor: cursor,
    limit: 25,
  })

  const { toggleFavorite } = useJournalMutations()

  // Track items across pagination
  const currentItems = timelineData?.items || []
  const nextCursor = timelineData?.next_cursor

  const resetPagination = () => {
    setCursor(null)
    setAccumulatedItems([])
  }

  const handleMoodFilter = (mood?: Mood) => {
    setSelectedMood(mood)
    resetPagination()
  }

  const handleYearChange = (year: number | 'all') => {
    setSelectedYear(year)
    if (year === 'all') {
      setSelectedMonth('all')
    }
    resetPagination()
  }

  const handleMonthChange = (month: number | 'all') => {
    if (month !== 'all' && selectedYear === 'all') {
      setSelectedYear(CURRENT_YEAR)
    }
    setSelectedMonth(month)
    resetPagination()
  }

  const handleClearFilters = () => {
    setSelectedMood(undefined)
    setSelectedYear('all')
    setSelectedMonth('all')
    resetPagination()
  }

  const hasActiveFilters =
    selectedMood !== undefined || selectedYear !== 'all' || selectedMonth !== 'all'

  const handleLoadMore = () => {
    if (nextCursor) {
      setAccumulatedItems((prev) => [...prev, ...currentItems])
      setCursor(nextCursor)
    }
  }

  const allItems = [...accumulatedItems, ...currentItems]

  return (
    <Stack spacing={3.5} sx={{ width: '100%' }}>
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: -0.5 }}>
          Timeline
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          A continuous record of your journey over time.
        </Typography>
      </Box>

      {/* Year & Month filter */}
      <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        <FormControl size="small" sx={{ minWidth: 130 }}>
          <InputLabel>Year</InputLabel>
          <Select
            label="Year"
            value={selectedYear}
            onChange={(e) => handleYearChange(e.target.value as number | 'all')}
          >
            <MenuItem value="all">All years</MenuItem>
            {YEAR_OPTIONS.map((yr) => (
              <MenuItem key={yr} value={yr}>
                {yr}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Month</InputLabel>
          <Select
            label="Month"
            value={selectedMonth}
            onChange={(e) => handleMonthChange(e.target.value as number | 'all')}
          >
            <MenuItem value="all">All months</MenuItem>
            {MONTH_OPTIONS.map((m) => (
              <MenuItem key={m.value} value={m.value}>
                {m.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {hasActiveFilters && (
          <Button size="small" onClick={handleClearFilters} sx={{ textTransform: 'none' }}>
            Clear filters
          </Button>
        )}
      </Stack>

      {/* Mood quick filter pills */}
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button
          size="small"
          variant={selectedMood === undefined ? 'contained' : 'outlined'}
          onClick={() => handleMoodFilter(undefined)}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
        >
          All
        </Button>
        {MOODS.map((m) => (
          <Button
            key={m.value}
            size="small"
            variant={selectedMood === m.value ? 'contained' : 'outlined'}
            onClick={() => handleMoodFilter(m.value)}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              borderColor: m.borderColor,
              color: selectedMood === m.value ? '#fff' : m.color,
              bgcolor: selectedMood === m.value ? m.color : 'transparent',
              '&:hover': {
                bgcolor: selectedMood === m.value ? m.color : m.bgColor,
              },
            }}
          >
            {m.emoji} {m.label}
          </Button>
        ))}
      </Stack>

      {/* Entries List */}
      {isPending && allItems.length === 0 ? (
        <Stack sx={{ py: 12, alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Stack>
      ) : isError ? (
        <EmptyState
          title="Unable to load timeline"
          description="Please check your connection and try again."
        />
      ) : allItems.length === 0 ? (
        <EmptyState
          title="No entries found"
          description="Write entries on Today or the Calendar to see your timeline grow."
          icon={<ClockIcon sx={{ fontSize: 28 }} />}
        />
      ) : (
        <Stack spacing={2}>
          {allItems.map((entry) => (
            <JournalEntryCard
              key={`${entry.id}-${entry.created_at}`}
              entry={entry}
              showDate
              onToggleFavorite={(id) => toggleFavorite.mutate(id)}
            />
          ))}

          {nextCursor && (
            <Box sx={{ textAlign: 'center', pt: 2 }}>
              <Button
                variant="outlined"
                onClick={handleLoadMore}
                sx={{ borderRadius: 2, px: 3, textTransform: 'none', fontWeight: 600 }}
              >
                Load older entries
              </Button>
            </Box>
          )}
        </Stack>
      )}
    </Stack>
  )
}
