import { NavLink } from 'react-router'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'

const links = [
  { to: '/admin/media', label: 'Public' },
  { to: '/admin/media/private', label: 'Private' },
  { to: '/admin/media/trash', label: 'Trash' },
]

export default function MediaNavigation() {
  return (
    <Stack component="nav" aria-label="Media sections" direction="row" spacing={1} sx={{ borderBottom: 1, borderColor: 'divider' }}>
      {links.map(({ to, label }) => (
        <Button
          key={to}
          component={NavLink}
          to={to}
          end
          sx={{
            color: 'text.secondary',
            borderRadius: 0,
            borderBottom: 2,
            borderColor: 'transparent',
            '&[aria-current="page"]': { color: 'primary.main', borderColor: 'primary.main' },
          }}
        >
          {label}
        </Button>
      ))}
    </Stack>
  )
}
