import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { useAppStore } from './store/appStore'
import LandingPage from './pages/LandingPage'
import PrivacyPage, { LicensePage } from './pages/PrivacyPage'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const TemplatesPage = lazy(() => import('./pages/TemplatesPage'))
const EditorPage = lazy(() => import('./pages/EditorPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

export default function App() {
  const init = useAppStore((state) => state.init)
  const ready = useAppStore((state) => state.ready)
  const theme = useAppStore((state) => state.settings.theme)

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => {
    if (theme !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      document.documentElement.classList.toggle('dark', media.matches)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme])

  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => {
      if (!useAppStore.getState().dirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [])

  if (!ready) return <div className="page-wrap" style={{ padding: 32 }}>Loading ProposalZero…</div>

  return (
    <Suspense fallback={<div className="page-wrap" style={{ padding: 32 }}>Loading…</div>}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/templates/:id" element={<TemplatesPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/editor/:id" element={<EditorPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/clients" element={<Navigate to="/settings" replace />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/license" element={<LicensePage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
