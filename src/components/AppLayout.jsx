import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BookOpen,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { isRemoteApiEnabled } from '../services/apiClient.js';

const PAGE_META = {
  '/': {
    title: 'Overview',
    subtitle: 'Collection availability, active circulation, and overdue alerts',
  },
  '/books': {
    title: 'Book Catalog',
    subtitle: 'Manage titles, ISBN inventory, shelf locations, and stock counts',
  },
  '/circulation': {
    title: 'Circulation Desk',
    subtitle: 'Issue books, process returns, renew due dates, and track late fees',
  },
  '/members': {
    title: 'Library Members',
    subtitle: 'Manage reader registrations, contact details, and borrowing status',
  },
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const { resetDemoData, error } = useLibrary();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const meta = PAGE_META[location.pathname] || PAGE_META['/'];
  const initials = (user?.name || 'LB')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  function closeSidebar() {
    setSidebarOpen(false);
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand-header">
          <div className="brand-mark">
            <Library size={20} />
          </div>
          <div>
            <div className="brand-title">Athenaeum</div>
            <div className="brand-subtitle">Library Desk</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </NavLink>
          <NavLink
            to="/books"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <BookOpen size={18} />
            <span>Books Catalog</span>
          </NavLink>
          <NavLink
            to="/circulation"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <ArrowLeftRight size={18} />
            <span>Issue & Return</span>
          </NavLink>
          <NavLink
            to="/members"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <Users size={18} />
            <span>Members</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">{user?.name || 'Librarian'}</div>
              <div className="user-role">{user?.role || 'Librarian'}</div>
            </div>
          </div>

          {!isRemoteApiEnabled() && (
            <button
              type="button"
              className="btn btn-sidebar btn-sm"
              onClick={resetDemoData}
              title="Restore initial sample catalog and loans"
            >
              <RotateCcw size={15} />
              <span>Reset Demo Data</span>
            </button>
          )}

          <button type="button" className="btn btn-sidebar btn-sm" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setSidebarOpen((prev) => !prev)}
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div>
              <h1 className="page-title">{meta.title}</h1>
              <p className="page-subtitle">{meta.subtitle}</p>
            </div>
          </div>

          <div className="topbar-actions">
            <span className="badge badge-neutral">
              {isRemoteApiEnabled() ? 'Connected to API' : 'Local Demo Storage'}
            </span>
          </div>
        </header>

        <main className="page-content">
          {error && <div className="alert alert-error">{error}</div>}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
