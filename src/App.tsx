import { Suspense, lazy } from 'react'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { Navigate, Route, Routes } from 'react-router'
import GlobalQuerySnackbar from './components/GlobalQuerySnackbar'
import AdminLayout from './layouts/AdminLayout'
import BlogDetailPage from './pages/BlogDetailPage'
import BlogListPage from './pages/BlogListPage'
import NoteViewPage from './pages/admin/NoteViewPage'
import DashboardPage from './pages/admin/DashboardPage'
import LoginPage from './pages/admin/LoginPage'
import MediaPage from './pages/admin/MediaPage'
import PrivateMediaPage from './pages/admin/PrivateMediaPage'
import NoteEditorPage from './pages/admin/NoteEditorPage'
import NotesEmptyPane from './pages/admin/notes/NotesEmptyPane'
import NotesWorkspace from './pages/admin/notes/NotesWorkspace'
import PostEditorPage from './pages/admin/PostEditorPage'
import PostsPage from './pages/admin/PostsPage'
import JournalCalendarPage from './pages/admin/journal/JournalCalendarPage'
import JournalDayPage from './pages/admin/journal/JournalDayPage'
import JournalDetailPage from './pages/admin/journal/JournalDetailPage'
import JournalEditorPage from './pages/admin/journal/JournalEditorPage'
import JournalFavoritesPage from './pages/admin/journal/JournalFavoritesPage'
import JournalLayout from './pages/admin/journal/JournalLayout'
import JournalMemoriesPage from './pages/admin/journal/JournalMemoriesPage'
import JournalSearchPage from './pages/admin/journal/JournalSearchPage'
import JournalTodayPage from './pages/admin/journal/JournalTodayPage'
import JournalDashboardPage from './pages/admin/journal/JournalDashboardPage'
import JournalTimelinePage from './pages/admin/journal/JournalTimelinePage'
import JournalTrashPage from './pages/admin/journal/JournalTrashPage'
import MindmapEditorPage from './pages/admin/mindmap/MindmapEditorPage'
import MindmapListPage from './pages/admin/mindmap/MindmapListPage'
import QuotesPage from './pages/admin/journal/QuotesPage'
import RecallCardsPage from './pages/admin/recall/RecallCardsPage'
import RecallReviewPage from './pages/admin/recall/RecallReviewPage'
import ReaderPage from './pages/admin/reader/ReaderPage'
import TasksPage from './pages/admin/tasks/TasksPage'
import HabitsPage from './pages/admin/habits/HabitsPage'
import GoalsPage from './pages/admin/goals/GoalsPage'
import ExpensesPage from './pages/admin/expenses/ExpensesPage'
import TimerPage from './pages/admin/timer/TimerPage'
import ProjectsPage from './pages/admin/projects/ProjectsPage'
import ProjectDetailPage from './pages/admin/projects/ProjectDetailPage'
import DrawingsListPage from './pages/admin/drawings/DrawingsListPage'
const DrawingEditorPage = lazy(() => import('./pages/admin/drawings/DrawingEditorPage'))
import { ThemePresetProvider } from './context/ThemePresetContext'
import { useThemePreset } from './hooks/useThemePreset'

function AppThemed() {
  const { theme } = useThemePreset()

  return (
    <ThemeProvider theme={theme} defaultMode="light">
      <CssBaseline />
      <Routes>
        <Route path="/" element={<BlogListPage />} />
        <Route path="/blog" element={<Navigate to="/" replace />} />
        <Route path="/blog/:slug" element={<BlogDetailPage />} />
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="posts" element={<PostsPage />} />
          <Route path="posts/new" element={<PostEditorPage />} />
          <Route path="posts/:id/edit" element={<PostEditorPage />} />
          <Route path="notes" element={<NotesWorkspace />}>
            <Route index element={<NotesEmptyPane />} />
            <Route path="all" element={<NotesEmptyPane />} />
            <Route path="favorites" element={<NotesEmptyPane />} />
            <Route path="recent" element={<NotesEmptyPane />} />
            <Route path="archive" element={<NotesEmptyPane />} />
            <Route path="unfiled" element={<NotesEmptyPane />} />
            <Route path="notebooks" element={<NotesEmptyPane />} />
            <Route path="notebooks/:notebookId" element={<NotesEmptyPane />} />
            <Route path="new" element={<NoteEditorPage />} />
            <Route path=":id" element={<NoteViewPage />} />
            <Route path=":id/edit" element={<NoteEditorPage />} />
          </Route>
          <Route path="journal" element={<JournalLayout />}>
            <Route index element={<JournalTodayPage />} />
            <Route path="dashboard" element={<JournalDashboardPage />} />
            <Route path="new" element={<JournalEditorPage />} />
            <Route path="calendar" element={<JournalCalendarPage />} />
            <Route path="day/:date" element={<JournalDayPage />} />
            <Route path="timeline" element={<JournalTimelinePage />} />
            <Route path="favorites" element={<JournalFavoritesPage />} />
            <Route path="memories" element={<JournalMemoriesPage />} />
            <Route path="quotes" element={<QuotesPage />} />
            <Route path="search" element={<JournalSearchPage />} />
            <Route path="trash" element={<JournalTrashPage />} />
            <Route path=":id" element={<JournalDetailPage />} />
            <Route path=":id/edit" element={<JournalEditorPage />} />
          </Route>
          <Route path="mindmaps" element={<MindmapListPage />} />
          <Route path="mindmaps/:id" element={<MindmapEditorPage />} />
          <Route path="recall" element={<RecallReviewPage />} />
          <Route path="recall/cards" element={<RecallCardsPage />} />
          <Route path="reader" element={<ReaderPage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="habits" element={<HabitsPage />} />
          <Route path="goals" element={<GoalsPage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="timer" element={<TimerPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:id" element={<ProjectDetailPage />} />
          <Route path="drawings" element={<DrawingsListPage />} />
          <Route
            path="drawings/:id"
            element={
              <Suspense fallback={null}>
                <DrawingEditorPage />
              </Suspense>
            }
          />
          <Route path="media" element={<MediaPage key="media" collection="media" />} />
          <Route path="media/private" element={<PrivateMediaPage />} />
          <Route path="media/trash" element={<MediaPage key="trash" collection="trash" />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <GlobalQuerySnackbar />
    </ThemeProvider>
  )
}

function App() {
  return (
    <ThemePresetProvider>
      <AppThemed />
    </ThemePresetProvider>
  )
}

export default App
