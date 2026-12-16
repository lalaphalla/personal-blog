import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import InsertDriveFileOutlined from '@mui/icons-material/InsertDriveFileOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Link from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import { getErrorMessage } from '../../config/queryClient'
import { adminListPrivateMedia, type PrivateMediaItem, type PrivateMediaKind } from '../../services/adminApi'
import MediaNavigation from './MediaNavigation'
import { MEDIA_PAGE_SIZE, formatMediaSize, mediaHref } from './mediaUtils'

const kindLabel: Record<PrivateMediaKind, string> = {
  journal_image: 'Journal image',
  book_file: 'Book file',
  book_cover: 'Book cover',
}

function readerUrl(bookId: number) {
  const base = import.meta.env.VITE_BANNALAY_URL?.trim()
  if (base) return `${base.replace(/\/+$/, '')}/read/${bookId}`
  if (import.meta.env.DEV) {
    const url = new URL(`/read/${bookId}`, window.location.origin)
    url.port = '5174'
    return url.href
  }
}

function PrivateMediaRow({ item }: { item: PrivateMediaItem }) {
  const url = item.url && mediaHref(item.url)
  const isJournal = item.kind === 'journal_image'
  const isBookFile = item.kind === 'book_file'

  return (
    <Stack
      component="li"
      direction="row"
      spacing={1.5}
      sx={{ px: 2, py: 1.5, alignItems: 'center', '& + &': { borderTop: 1, borderColor: 'divider' } }}
    >
      {url && !isBookFile ? (
        <Box
          component="img"
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          sx={{ width: 56, height: 48, objectFit: 'cover', borderRadius: 1, bgcolor: 'action.hover', flexShrink: 0 }}
        />
      ) : (
        <Box sx={{ display: 'grid', placeItems: 'center', width: 56, height: 48, borderRadius: 1, bgcolor: 'action.hover', flexShrink: 0 }}>
          <InsertDriveFileOutlined fontSize="small" color="action" />
        </Box>
      )}
      <Box sx={{ minWidth: 0, flex: 1, overflowWrap: 'anywhere' }}>
        {url ? (
          <Link
            href={url}
            target={isBookFile ? undefined : '_blank'}
            rel={isBookFile ? undefined : 'noreferrer'}
            variant="body2"
            aria-label={`${isBookFile ? 'Download' : 'Preview'} ${item.filename}`}
          >
            {item.filename}
          </Link>
        ) : (
          <Typography variant="body2">{item.filename}</Typography>
        )}
        <Typography variant="caption" color="text.secondary" component="div">
          {kindLabel[item.kind]} · {formatMediaSize(item.size_bytes)}
        </Typography>
        {item.owners.length === 0 ? (
          <Typography variant="caption" color="text.secondary">No owning record</Typography>
        ) : (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {item.owners.map((owner) => {
              const title = owner.title.trim() || `${isJournal ? 'Journal entry' : 'Book'} #${owner.id}`
              if (isJournal) {
                return (
                  <Link
                    key={owner.id}
                    component={RouterLink}
                    to={owner.in_trash ? '/admin/journal/trash' : `/admin/journal/${owner.id}`}
                    variant="caption"
                  >
                    {title}{owner.in_trash ? ' (Journal Trash)' : ''}
                  </Link>
                )
              }
              const bookUrl = readerUrl(owner.id)
              return bookUrl ? (
                <Link key={owner.id} href={bookUrl} target="_blank" rel="noreferrer" variant="caption">
                  {title}
                </Link>
              ) : (
                <Typography key={owner.id} variant="caption" color="text.secondary">{title}</Typography>
              )
            })}
          </Stack>
        )}
      </Box>
    </Stack>
  )
}

export default function PrivateMediaPage() {
  const [requestedPage, setPage] = useState(0)
  const { data: items = [], isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'private-media'],
    queryFn: ({ signal }) => adminListPrivateMedia(signal),
    gcTime: 0,
    meta: { suppressGlobalError: true },
  })
  const page = Math.min(requestedPage, Math.max(0, Math.ceil(items.length / MEDIA_PAGE_SIZE) - 1))
  const visible = items.slice(page * MEDIA_PAGE_SIZE, (page + 1) * MEDIA_PAGE_SIZE)

  return (
    <Stack spacing={2.5}>
      <Typography variant="h4" component="h1">Private Media</Typography>
      <MediaNavigation />

      {isPending ? (
        <Stack sx={{ alignItems: 'center', py: 8 }}>
          <CircularProgress aria-label="Loading private media" />
        </Stack>
      ) : isError ? (
        <Alert severity="error" action={<Button size="small" color="inherit" onClick={() => refetch()}>Retry</Button>}>
          {getErrorMessage(error)}
        </Alert>
      ) : items.length === 0 ? (
        <Alert severity="info">No private media yet.</Alert>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary">
            {items.length} {items.length === 1 ? 'file' : 'files'} · {formatMediaSize(items.reduce((sum, item) => sum + item.size_bytes, 0))}
          </Typography>
          <Paper variant="outlined">
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {visible.map((item) => <PrivateMediaRow key={`${item.kind}/${item.filename}`} item={item} />)}
            </Box>
            <TablePagination
              component="div"
              count={items.length}
              page={page}
              rowsPerPage={MEDIA_PAGE_SIZE}
              rowsPerPageOptions={[MEDIA_PAGE_SIZE]}
              onPageChange={(_, nextPage) => setPage(nextPage)}
              sx={{ borderTop: 1, borderColor: 'divider' }}
            />
          </Paper>
        </>
      )}
    </Stack>
  )
}
