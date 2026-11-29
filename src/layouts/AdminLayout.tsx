import { useEffect, useState, type ReactNode } from 'react'
import { Link as RouterLink, NavLink, Outlet, Navigate, useLocation, useNavigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import SearchIcon from '@mui/icons-material/Search'
import {
  BookOpenIcon,
  DrawingsIcon,
  ExpensesIcon,
  FileTextIcon,
  GoalsIcon,
  HabitsIcon,
  ImageIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  MindmapIcon,
  NewspaperIcon,
  ProjectsIcon,
  ReaderIcon,
  RecallIcon,
  TasksIcon,
  TimerIcon,
} from '../components/DocIcons'
import { getMe, logout } from '../services/authApi'
import CommandPalette from '../components/CommandPalette'
import ThemeToggleButton from '../components/ThemeToggleButton'

interface NavSubItem {
  label: string
  to: string
  icon: ReactNode
  end?: boolean
}

interface NavGroup {
  id: string
  label: string
  to?: string
  icon?: ReactNode
  items?: NavSubItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    to: '/admin',
    icon: <LayoutDashboardIcon />,
  },
  {
    id: 'writing',
    label: 'Writing',
    items: [
      { label: 'Posts', to: '/admin/posts', icon: <NewspaperIcon /> },
      { label: 'Notes', to: '/admin/notes', icon: <FileTextIcon /> },
      { label: 'Journal', to: '/admin/journal', icon: <BookOpenIcon />, end: true },
      { label: 'Quotes', to: '/admin/journal/quotes', icon: <BookOpenIcon /> },
      { label: 'Media', to: '/admin/media', icon: <ImageIcon /> },
    ],
  },
  {
    id: 'knowledge',
    label: 'Knowledge',
    items: [
      { label: 'Mindmaps', to: '/admin/mindmaps', icon: <MindmapIcon /> },
      { label: 'Drawings', to: '/admin/drawings', icon: <DrawingsIcon /> },
      { label: 'Recall', to: '/admin/recall', icon: <RecallIcon /> },
      { label: 'Reader', to: '/admin/reader', icon: <ReaderIcon /> },
    ],
  },
  {
    id: 'productivity',
    label: 'Productivity',
    items: [
      { label: 'Tasks', to: '/admin/tasks', icon: <TasksIcon /> },
      { label: 'Habits', to: '/admin/habits', icon: <HabitsIcon /> },
      { label: 'Goals', to: '/admin/goals', icon: <GoalsIcon /> },
      { label: 'Projects', to: '/admin/projects', icon: <ProjectsIcon /> },
      { label: 'Timer', to: '/admin/timer', icon: <TimerIcon /> },
    ],
  },
  {
    id: 'expenses',
    label: 'Expenses',
    to: '/admin/expenses',
    icon: <ExpensesIcon />,
  },
]

function isSubItemActive(pathname: string, item: NavSubItem): boolean {
  if (item.end) return pathname === item.to
  if (item.to === '/admin/journal') {
    return pathname.startsWith('/admin/journal') && !pathname.startsWith('/admin/journal/quotes')
  }
  return pathname.startsWith(item.to)
}

function isGroupActive(pathname: string, group: NavGroup): boolean {
  if (group.to === '/admin') return pathname === '/admin'
  if (group.to) return pathname.startsWith(group.to)
  return Boolean(group.items?.some((item) => isSubItemActive(pathname, item)))
}

function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [navOpen, setNavOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<{ id: string; el: HTMLElement } | null>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const { data: user, isPending, isError } = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: getMe,
    retry: false,
    staleTime: 5 * 60_000,
    meta: { suppressGlobalError: true },
  })

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      queryClient.removeQueries({ queryKey: ['admin', 'me'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] })
      navigate('/admin/login', { replace: true })
    },
    onError: () => { }, // handled by onSettled redirect; errors are global via cache
    meta: { suppressGlobalError: true },
  })

  if (isPending) {
    return (
      <Stack sx={{ minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Stack>
    )
  }

  if (isError || !user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  const { pathname } = location
  const isNotesRoute = pathname.startsWith('/admin/notes')
  const isJournalRoute = pathname.startsWith('/admin/journal')
  const isMindmapRoute = pathname.startsWith('/admin/mindmaps')
  const isFullBleed = isNotesRoute || isJournalRoute || isMindmapRoute
  const activeMenuGroup = menuAnchor
    ? NAV_GROUPS.find((g) => g.id === menuAnchor.id) ?? null
    : null

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky" color="default" elevation={1}>
        <Toolbar sx={{ gap: 1 }}>
          <IconButton
            edge="start"
            color="inherit"
            aria-label="Open navigation menu"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(true)}
            sx={{ display: { md: 'none' }, ml: -0.5 }}
          >
            <MenuIcon />
          </IconButton>
          <Typography
            variant="h6"
            noWrap
            sx={{
              mr: { md: 3 },
              flexGrow: { xs: 1, md: 0 },
              fontSize: { xs: '1.05rem', md: '1.25rem' },
            }}
          >
            Muni
          </Typography>
          <Stack
            direction="row"
            spacing={0.5}
            sx={{ display: { xs: 'none', md: 'flex' }, flex: 1, minWidth: 0, alignItems: 'center' }}
          >
            {NAV_GROUPS.map((group) => {
              const active = isGroupActive(pathname, group)
              if (group.to) {
                return (
                  <Button
                    key={group.id}
                    component={NavLink}
                    to={group.to}
                    end={group.to === '/admin'}
                    size="small"
                    sx={{
                      textTransform: 'none',
                      fontWeight: active ? 700 : 500,
                      color: active ? 'primary.main' : 'text.secondary',
                      bgcolor: active ? (theme) => alpha(theme.palette.primary.main, 0.08) : 'transparent',
                      px: 1.5,
                      borderRadius: 2,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {group.label}
                  </Button>
                )
              }

              const open = menuAnchor?.id === group.id
              return (
                <Button
                  key={group.id}
                  size="small"
                  endIcon={<KeyboardArrowDownIcon fontSize="small" />}
                  onClick={(e) => setMenuAnchor(open ? null : { id: group.id, el: e.currentTarget })}
                  aria-expanded={open}
                  aria-haspopup="menu"
                  sx={{
                    textTransform: 'none',
                    fontWeight: active ? 700 : 500,
                    color: active ? 'primary.main' : 'text.secondary',
                    bgcolor: active ? (theme) => alpha(theme.palette.primary.main, 0.08) : 'transparent',
                    px: 1.5,
                    borderRadius: 2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {group.label}
                </Button>
              )
            })}
          </Stack>

          <Menu
            anchorEl={menuAnchor?.el ?? null}
            open={Boolean(menuAnchor && activeMenuGroup)}
            onClose={() => setMenuAnchor(null)}
            slotProps={{
              paper: {
                sx: { minWidth: 200, borderRadius: 2, mt: 0.5 },
              },
            }}
          >
            {activeMenuGroup?.items?.map((item) => {
              const itemActive = isSubItemActive(pathname, item)
              return (
                <MenuItem
                  key={item.to}
                  selected={itemActive}
                  onClick={() => {
                    setMenuAnchor(null)
                    navigate(item.to)
                  }}
                  sx={{ gap: 1.5, py: 1 }}
                >
                  <Box sx={{ display: 'flex', color: itemActive ? 'primary.main' : 'text.secondary' }}>
                    {item.icon}
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: itemActive ? 700 : 500 }}>
                    {item.label}
                  </Typography>
                </MenuItem>
              )
            })}
          </Menu>
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            startIcon={<SearchIcon fontSize="small" />}
            onClick={() => setCmdOpen(true)}
            aria-label="Open command palette"
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              borderColor: 'divider',
              color: 'text.secondary',
              textTransform: 'none',
              px: 1.25,
              mr: 0.5,
              flexShrink: 0,
            }}
          >
            ⌘K
          </Button>
          <IconButton
            color="inherit"
            aria-label="Open command palette"
            onClick={() => setCmdOpen(true)}
            sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
          >
            <SearchIcon fontSize="small" />
          </IconButton>
          <ThemeToggleButton />
          <Button
            component={RouterLink}
            to="/blog"
            size="small"
            sx={{ display: { xs: 'none', md: 'inline-flex' }, flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            View blog →
          </Button>
          <Button
            size="small"
            onClick={() => logoutMutation.mutate()}
            sx={{ display: { xs: 'none', md: 'inline-flex' }, ml: 1, flexShrink: 0 }}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Drawer
        anchor="left"
        open={navOpen}
        onClose={() => setNavOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: 280,
              maxWidth: '85vw',
              borderTopRightRadius: 16,
              borderBottomRightRadius: 16,
            },
          },
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', px: 2.5, py: 2.25 }}>
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: 2,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
                fontSize: '0.95rem',
                flexShrink: 0,
              }}
            >
              M
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }} noWrap>
                Muni
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {user.username}
              </Typography>
            </Box>
          </Stack>
          <Divider />
          <List sx={{ px: 1, py: 1.5, overflowY: 'auto' }}>
            {NAV_GROUPS.map((group) => {
              if (group.to) {
                const selected = isGroupActive(pathname, group)
                return (
                  <ListItemButton
                    key={group.id}
                    component={NavLink}
                    to={group.to}
                    end={group.to === '/admin'}
                    selected={selected}
                    onClick={() => setNavOpen(false)}
                    sx={{
                      borderRadius: 2,
                      mb: 0.5,
                      '&.Mui-selected': {
                        bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
                        color: 'primary.main',
                        '&:hover': { bgcolor: (theme) => alpha(theme.palette.primary.main, 0.14) },
                        '& .MuiListItemIcon-root': { color: 'primary.main' },
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}>
                      {group.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={group.label}
                      slotProps={{ primary: { sx: { fontWeight: 600 } } }}
                    />
                  </ListItemButton>
                )
              }

              return (
                <Box key={group.id} sx={{ mt: 1.5, mb: 0.5 }}>
                  <Typography
                    variant="overline"
                    color="text.secondary"
                    sx={{ px: 2, display: 'block', fontWeight: 700, lineHeight: 1.8 }}
                  >
                    {group.label}
                  </Typography>
                  {group.items?.map((item) => {
                    const selected = isSubItemActive(pathname, item)
                    return (
                      <ListItemButton
                        key={item.to}
                        component={NavLink}
                        to={item.to}
                        selected={selected}
                        onClick={() => setNavOpen(false)}
                        sx={{
                          borderRadius: 2,
                          mb: 0.25,
                          '&.Mui-selected': {
                            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
                            color: 'primary.main',
                            '&:hover': {
                              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.14),
                            },
                            '& .MuiListItemIcon-root': { color: 'primary.main' },
                          },
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}>
                          {item.icon}
                        </ListItemIcon>
                        <ListItemText
                          primary={item.label}
                          slotProps={{ primary: { sx: { fontWeight: 600 } } }}
                        />
                      </ListItemButton>
                    )
                  })}
                </Box>
              )
            })}
          </List>
          <Box sx={{ flex: 1 }} />
          <Divider />
          <List sx={{ px: 1, py: 1 }}>
            <ListItemButton
              onClick={() => {
                setNavOpen(false)
                logoutMutation.mutate()
              }}
              sx={{ borderRadius: 2 }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}>
                <LogOutIcon />
              </ListItemIcon>
              <ListItemText primary="Logout" />
            </ListItemButton>
          </List>
        </Box>
      </Drawer>

      <Container
        component="main"
        maxWidth={isFullBleed ? false : 'lg'}
        disableGutters={isFullBleed}
        sx={{
          py: isFullBleed ? 0 : { xs: 2.5, md: 4 },
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
        }}
      >
        <Outlet />
      </Container>
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </Box>
  )
}

export default AdminLayout
