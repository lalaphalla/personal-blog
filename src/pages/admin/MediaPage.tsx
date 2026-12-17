import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import Link from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import { getErrorMessage } from '../../config/queryClient'
import { journalKeys } from '../../hooks/useJournalQueries'
import {
  adminClearMediaTrash,
  adminListImages,
  adminMoveJournalImages,
  adminPurgeImages,
  adminRestoreImage,
  adminTrashImage,
  adminUploadImage,
  type JournalMediaMoveResult,
  type UploadedImage,
} from '../../services/adminApi'
import MediaNavigation from './MediaNavigation'
import { MEDIA_PAGE_SIZE, formatMediaSize, mediaHref } from './mediaUtils'

const imagesKey = ['admin', 'images'] as const

type MediaAction =
  | { kind: 'trash'; filename: string }
  | { kind: 'privatize'; filenames: string[] }
  | { kind: 'restore'; filename: string }
  | { kind: 'purge'; filenames: string[] }
  | { kind: 'clear' }

type ConfirmedAction = Exclude<MediaAction, { kind: 'restore' }>

function lastPage(count: number) {
  return Math.max(0, Math.ceil(count / MEDIA_PAGE_SIZE) - 1)
}

async function runMediaAction(action: MediaAction): Promise<JournalMediaMoveResult | void> {
  switch (action.kind) {
    case 'trash':
      return adminTrashImage(action.filename)
    case 'privatize':
      return adminMoveJournalImages(action.filenames)
    case 'restore':
      return adminRestoreImage(action.filename)
    case 'purge':
      return adminPurgeImages(action.filenames)
    case 'clear':
      return adminClearMediaTrash()
  }
}

function confirmationText(action: ConfirmedAction) {
  switch (action.kind) {
    case 'trash':
      return {
        title: 'Move image to Trash?',
        description: `Moving “${action.filename}” will make its public URL unavailable until you restore it.`,
        button: 'Move to Trash',
      }
    case 'privatize':
      return {
        title: 'Move selected images to Private?',
        description: 'Eligible journal images will still load in your journal after sign-in. Their old public links will stop working. Images shared with a post or other workspace content will stay public.',
        button: 'Move to Private',
      }
    case 'purge':
      return {
        title: action.filenames.length === 1 ? 'Permanently delete image?' : 'Permanently delete selected images?',
        description: action.filenames.length === 1
          ? `“${action.filenames[0]}” will be permanently deleted. This action cannot be undone.`
          : `These ${action.filenames.length} images will be permanently deleted. This action cannot be undone.`,
        button: 'Delete permanently',
      }
    case 'clear':
      return {
        title: 'Empty Media Trash?',
        description: 'This will permanently delete all images in Trash, including those on other pages. This action cannot be undone.',
        button: 'Empty Trash',
      }
  }
}

function MediaPage({ collection }: { collection: 'media' | 'trash' }) {
  const queryClient = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [requestedPage, setPage] = useState(0)
  const [selection, setSelection] = useState<Set<string>>(() => new Set())
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [moveResult, setMoveResult] = useState<JournalMediaMoveResult | null>(null)
  const [confirmation, setConfirmation] = useState<ConfirmedAction | null>(null)
  const isTrash = collection === 'trash'
  const queryKey = [...imagesKey, collection] as const

  const { data: images = [], isPending, isError, error, refetch } = useQuery({
    queryKey,
    queryFn: () => adminListImages(collection),
    meta: { suppressGlobalError: true },
  })
  const page = Math.min(requestedPage, lastPage(images.length))
  const visibleImages = images.slice(page * MEDIA_PAGE_SIZE, (page + 1) * MEDIA_PAGE_SIZE)
  const selectedFilenames = images.filter(({ filename }) => selection.has(filename)).map(({ filename }) => filename)
  const visibleSelectionCount = visibleImages.filter(({ filename }) => selection.has(filename)).length
  const pageSelected = visibleImages.length > 0 && visibleSelectionCount === visibleImages.length

  const uploadMutation = useMutation({
    mutationFn: adminUploadImage,
    meta: { suppressGlobalError: true },
    onSuccess: async () => {
      setPage(0)
      await queryClient.invalidateQueries({ queryKey: imagesKey })
    },
    onError: (uploadError) => setActionError(getErrorMessage(uploadError)),
  })

  const actionMutation = useMutation({
    mutationFn: runMediaAction,
    meta: { suppressGlobalError: true },
    onSuccess: (result, action) => {
      if (action.kind === 'clear') setSelection(new Set())
      if (action.kind === 'purge') changeSelection(action.filenames, false)
      if (action.kind === 'restore') changeSelection([action.filename], false)
      if (result) {
        setMoveResult(result)
        changeSelection(result.moved, false)
      }
    },
    onError: (error) => setActionError(getErrorMessage(error)),
    onSettled: async (_, _error, action) => {
      const refreshes = [queryClient.invalidateQueries({ queryKey: imagesKey })]
      if (action.kind === 'privatize') {
        refreshes.push(
          queryClient.invalidateQueries({ queryKey: ['admin', 'private-media'] }),
          queryClient.invalidateQueries({ queryKey: journalKeys.all }),
        )
      }
      await Promise.all(refreshes)
      const current = queryClient.getQueryData<UploadedImage[]>(queryKey)
      if (current) setPage((previous) => Math.min(previous, lastPage(current.length)))
    },
  })
  const busy = uploadMutation.isPending || actionMutation.isPending
  const dialog = confirmation && confirmationText(confirmation)

  function changeSelection(filenames: string[], checked: boolean) {
    setSelection((current) => {
      const next = new Set(current)
      for (const filename of filenames) {
        if (checked) next.add(filename)
        else next.delete(filename)
      }
      return next
    })
  }

  function submitAction(action: MediaAction) {
    setActionError(null)
    setMoveResult(null)
    setConfirmation(null)
    actionMutation.mutate(action)
  }

  async function copyUrl(url: string) {
    setActionError(null)
    try {
      await navigator.clipboard.writeText(url)
      setCopiedUrl(url)
      window.setTimeout(() => setCopiedUrl((current) => (current === url ? null : current)), 1500)
    } catch {
      setActionError('Clipboard unavailable. You can copy the URL from the image link.')
    }
  }

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Typography variant="h4" component="h1">{isTrash ? 'Media Trash' : 'Media'}</Typography>
        {isTrash ? (
          <Button
            color="error"
            variant="outlined"
            disabled={busy || isError || images.length === 0}
            onClick={() => setConfirmation({ kind: 'clear' })}
          >
            Empty Trash
          </Button>
        ) : (
          <>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                setActionError(null)
                uploadMutation.mutate(file)
              }}
            />
            <Button variant="contained" onClick={() => fileRef.current?.click()} disabled={busy}>
              {uploadMutation.isPending ? 'Uploading…' : 'Upload image'}
            </Button>
          </>
        )}
      </Stack>

      <MediaNavigation />

      {actionError && <Alert severity="error" onClose={() => setActionError(null)}>{actionError}</Alert>}
      {moveResult && (
        <Alert severity={moveResult.skipped.length ? 'warning' : 'success'} onClose={() => setMoveResult(null)}>
          {moveResult.moved.length} moved to Private. {moveResult.skipped.length > 0 && `${moveResult.skipped.length} skipped.`}
          {moveResult.skipped.length > 0 && (
            <Box component="details" sx={{ overflowWrap: 'anywhere' }}>
              <summary>See skipped images</summary>
              <ul>
                {moveResult.skipped.map(({ filename, reason }) => <li key={filename}>{filename} · {reason}</li>)}
              </ul>
            </Box>
          )}
        </Alert>
      )}

      {isPending ? (
        <Stack sx={{ alignItems: 'center', py: 8 }}>
          <CircularProgress aria-label="Loading media" />
        </Stack>
      ) : isError ? (
        <Alert severity="error" action={<Button size="small" color="inherit" onClick={() => refetch()}>Retry</Button>}>
          {getErrorMessage(error)}
        </Alert>
      ) : images.length === 0 ? (
        <Alert severity="info">{isTrash ? 'Trash is empty.' : 'No images uploaded yet.'}</Alert>
      ) : (
        <Paper variant="outlined">
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', p: 1, pr: 2 }}>
            <Checkbox
              checked={pageSelected}
              indeterminate={visibleSelectionCount > 0 && !pageSelected}
              disabled={busy}
              onChange={(_, checked) => changeSelection(visibleImages.map(({ filename }) => filename), checked)}
              slotProps={{ input: { 'aria-label': 'Select images on this page' } }}
            />
            <Typography variant="body2" aria-live="polite">{selectedFilenames.length} selected</Typography>
            <Button
              size="small"
              color={isTrash ? 'error' : 'primary'}
              loading={actionMutation.isPending && actionMutation.variables?.kind === 'privatize'}
              disabled={busy || selectedFilenames.length === 0}
              onClick={() => setConfirmation({ kind: isTrash ? 'purge' : 'privatize', filenames: selectedFilenames })}
              sx={{ ml: 'auto' }}
            >
              {isTrash ? 'Delete selected' : 'Move to Private'}
            </Button>
          </Stack>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {visibleImages.map((image) => (
              <Box
                component="li"
                key={image.filename}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) auto' },
                  alignItems: 'center',
                  gap: 1,
                  px: 2,
                  py: 1.25,
                  borderTop: 1,
                  borderColor: 'divider',
                }}
              >
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                  <Checkbox
                    size="small"
                    checked={selection.has(image.filename)}
                    disabled={busy}
                    onChange={(_, checked) => changeSelection([image.filename], checked)}
                    slotProps={{ input: { 'aria-label': `Select ${image.filename}` } }}
                  />
                  <Box
                    component="img"
                    src={mediaHref(image.thumbnail_url || image.url)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    sx={{ width: 56, height: 48, objectFit: 'cover', borderRadius: 1, bgcolor: 'action.hover', flexShrink: 0 }}
                  />
                  <Box sx={{ minWidth: 0 }}>
                    <Link
                      href={mediaHref(image.url)}
                      target="_blank"
                      rel="noreferrer"
                      variant="body2"
                      title={image.filename}
                      sx={{ display: 'block', overflowWrap: 'anywhere' }}
                    >
                      {image.filename}
                    </Link>
                    <Typography variant="caption" color="text.secondary">
                      {formatMediaSize(image.size_bytes)} · {new Date(image.created_at * 1000).toLocaleDateString()}
                    </Typography>
                  </Box>
                </Stack>
                <Stack direction="row" spacing={0.5} useFlexGap sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  {isTrash ? (
                    <>
                      <Button size="small" disabled={busy} onClick={() => submitAction({ kind: 'restore', filename: image.filename })}>
                        Restore
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        disabled={busy}
                        onClick={() => setConfirmation({ kind: 'purge', filenames: [image.filename] })}
                      >
                        Delete permanently
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="small" onClick={() => void copyUrl(image.url)}>
                        {copiedUrl === image.url ? 'Copied' : 'Copy URL'}
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        disabled={busy}
                        onClick={() => setConfirmation({ kind: 'trash', filename: image.filename })}
                      >
                        Move to Trash
                      </Button>
                    </>
                  )}
                </Stack>
              </Box>
            ))}
          </Box>
          <TablePagination
            component="div"
            count={images.length}
            page={page}
            rowsPerPage={MEDIA_PAGE_SIZE}
            rowsPerPageOptions={[MEDIA_PAGE_SIZE]}
            onPageChange={(_, nextPage) => setPage(nextPage)}
            sx={{ borderTop: 1, borderColor: 'divider' }}
          />
        </Paper>
      )}

      <Dialog
        open={Boolean(dialog)}
        onClose={() => setConfirmation(null)}
        aria-labelledby="media-confirm-title"
        aria-describedby="media-confirm-description"
      >
        <DialogTitle id="media-confirm-title">{dialog?.title}</DialogTitle>
        <DialogContent>
          <DialogContentText id="media-confirm-description">{dialog?.description}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button autoFocus onClick={() => setConfirmation(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => confirmation && submitAction(confirmation)}
          >
            {dialog?.button}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

export default MediaPage
