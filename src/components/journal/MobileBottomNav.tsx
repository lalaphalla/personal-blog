import { useState, type ReactNode } from 'react'
import { Link as RouterLink, NavLink, useLocation } from 'react-router'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import {
  CalendarIcon,
  ClockIcon,
  HeartIcon,
  LayoutDashboardIcon,
  MoreHorizontalIcon,
  PlusIcon,
  QuoteIcon,
  SearchIcon,
  SparklesIcon,
  SunIcon,
  TrashIcon,
} from '../DocIcons'

interface MobileTab {
  label: string
  to: string
  icon: ReactNode
  end?: boolean
}

const PRIMARY_TABS: MobileTab[] = [
  { label: 'Today', to: '/admin/journal', icon: <SunIcon />, end: true },
  { label: 'Dashboard', to: '/admin/journal/dashboard', icon: <LayoutDashboardIcon /> },
  { label: 'Calendar', to: '/admin/journal/calendar', icon: <CalendarIcon /> },
  { label: 'Timeline', to: '/admin/journal/timeline', icon: <ClockIcon /> },
]

const MORE_ITEMS: MobileTab[] = [
  { label: 'Memories', to: '/admin/journal/memories', icon: <SparklesIcon /> },
  { label: 'Favorites', to: '/admin/journal/favorites', icon: <HeartIcon /> },
  { label: 'Quotes', to: '/admin/journal/quotes', icon: <QuoteIcon /> },
  { label: 'Search', to: '/admin/journal/search', icon: <SearchIcon /> },
]

export default function MobileBottomNav() {
  const theme = useTheme()
  const location = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)

  const isMoreRouteActive =
    MORE_ITEMS.some((item) => location.pathname.startsWith(item.to)) ||
    location.pathname.startsWith('/admin/journal/trash') ||
    location.pathname.startsWith('/admin/journal/new')

  const isMoreHighlighted = moreOpen || isMoreRouteActive

  return (
    <>
      <Paper
        elevation={3}
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 1100,
          display: { xs: 'block', md: 'none' },
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          pb: 'env(safe-area-inset-bottom, 8px)',
        }}
      >
        <Stack
          direction="row"
          sx={{
            height: 56,
            alignItems: 'center',
            justifyContent: 'space-around',
          }}
        >
          {PRIMARY_TABS.map((tab) => {
            const isActive = tab.end
              ? location.pathname === tab.to
              : location.pathname.startsWith(tab.to)

            return (
              <Box
                key={tab.to}
                component={NavLink}
                to={tab.to}
                sx={{
                  flex: 1,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textDecoration: 'none',
                  color: isActive ? 'primary.main' : 'text.secondary',
                  bgcolor: isActive ? alpha(theme.palette.primary.main, 0.05) : 'transparent',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.icon}
                <Typography
                  variant="caption"
                  sx={{ fontSize: '0.68rem', fontWeight: isActive ? 600 : 400 }}
                >
                  {tab.label}
                </Typography>
              </Box>
            )
          })}

          <Box
            component="button"
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-label="More journal sections"
            sx={{
              flex: 1,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              border: 0,
              cursor: 'pointer',
              color: isMoreHighlighted ? 'primary.main' : 'text.secondary',
              bgcolor: isMoreHighlighted
                ? alpha(theme.palette.primary.main, 0.05)
                : 'transparent',
              transition: 'all 0.15s ease',
            }}
          >
            <MoreHorizontalIcon />
            <Typography
              variant="caption"
              sx={{ fontSize: '0.68rem', fontWeight: isMoreHighlighted ? 600 : 400 }}
            >
              More
            </Typography>
          </Box>
        </Stack>
      </Paper>

      <Drawer
        anchor="bottom"
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        sx={{ display: { xs: 'block', md: 'none' } }}
        slotProps={{
          paper: {
            sx: {
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              p: 2,
              pb: 'calc(env(safe-area-inset-bottom, 8px) + 16px)',
            },
          },
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 4,
            borderRadius: 2,
            bgcolor: 'divider',
            mx: 'auto',
            mb: 2,
          }}
        />

        <Button
          component={RouterLink}
          to="/admin/journal/new"
          onClick={() => setMoreOpen(false)}
          variant="contained"
          color="primary"
          fullWidth
          startIcon={<PlusIcon />}
          sx={{
            mb: 1.5,
            py: 1,
            fontWeight: 600,
            borderRadius: 2,
            textTransform: 'none',
            boxShadow: 'none',
          }}
        >
          New Entry
        </Button>

        <List disablePadding>
          {MORE_ITEMS.map((item) => {
            const isActive = location.pathname.startsWith(item.to)
            return (
              <ListItemButton
                key={item.to}
                component={NavLink}
                to={item.to}
                onClick={() => setMoreOpen(false)}
                sx={{
                  borderRadius: 1.5,
                  mb: 0.5,
                  color: isActive ? 'primary.main' : 'text.secondary',
                  bgcolor: isActive ? alpha(theme.palette.primary.main, 0.08) : 'transparent',
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{ primary: { sx: { fontSize: '0.95rem', fontWeight: 'inherit' } } }}
                />
              </ListItemButton>
            )
          })}
        </List>

        <Divider sx={{ my: 1 }} />

        <List disablePadding>
          <ListItemButton
            component={NavLink}
            to="/admin/journal/trash"
            onClick={() => setMoreOpen(false)}
            sx={{
              borderRadius: 1.5,
              color: location.pathname.startsWith('/admin/journal/trash')
                ? 'error.main'
                : 'text.secondary',
              bgcolor: location.pathname.startsWith('/admin/journal/trash')
                ? alpha(theme.palette.error.main, 0.08)
                : 'transparent',
            }}
          >
            <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
              <TrashIcon />
            </ListItemIcon>
            <ListItemText
              primary="Recently Deleted"
              slotProps={{ primary: { sx: { fontSize: '0.95rem' } } }}
            />
          </ListItemButton>
        </List>
      </Drawer>
    </>
  )
}
