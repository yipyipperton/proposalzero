import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { FileText, LayoutTemplate, Plus, Settings } from 'lucide-react'
import { Logo, GithubIcon } from '../components/Logo'
import { GITHUB_URL } from '../data/defaults'
import { useAppStore } from '../store/appStore'

export function AppLayout() {
  const location = useLocation()
  const toasts = useAppStore((state) => state.toasts)
  const dismiss = useAppStore((state) => state.dismissToast)
  const editor = location.pathname.startsWith('/editor')

  return (
    <div className="app-shell">
      {editor ? null : (
        <header className="topbar">
          <div className="topbar-inner">
            <NavLink to="/" aria-label="ProposalZero home"><Logo /></NavLink>
            <nav className="nav-links" aria-label="Primary">
              <NavLink to="/templates">Templates</NavLink>
              <NavLink to="/#features">Features</NavLink>
              <NavLink to="/#faq">FAQ</NavLink>
              <NavLink to="/dashboard">Dashboard</NavLink>
              <a href={GITHUB_URL} target="_blank" rel="noreferrer"><GithubIcon /> GitHub</a>
              <NavLink className="btn btn-accent" to="/dashboard?new=1">Create proposal</NavLink>
            </nav>
          </div>
        </header>
      )}
      <Outlet />
      {editor ? null : (
        <nav className="mobile-nav" aria-label="Mobile">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/templates"><LayoutTemplate size={18} />Templates</NavLink>
          <NavLink to="/dashboard"><FileText size={18} />Proposals</NavLink>
          <NavLink to="/dashboard?new=1"><Plus size={18} />Create</NavLink>
          <NavLink to="/settings"><Settings size={18} />Settings</NavLink>
        </nav>
      )}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((toast) => (
          <button key={toast.id} className={`toast ${toast.tone}`} type="button" onClick={() => dismiss(toast.id)}>
            {toast.title}
          </button>
        ))}
      </div>
    </div>
  )
}
