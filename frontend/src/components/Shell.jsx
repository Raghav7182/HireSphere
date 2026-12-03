import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BriefcaseBusiness,
  LayoutDashboard,
  Search,
  UserRound,
  FileCheck2,
  CalendarDays,
  Bell,
  LogOut,
  Building2,
  ShieldCheck
} from 'lucide-react';
import { clearAuth } from '../redux/slices/authSlice';
import '../styles/Shell.css';

function Shell() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const role = user?.role || 'candidate';
  const links =
    role === 'candidate'
      ? [
          { to: '/candidate', label: 'Overview', icon: LayoutDashboard },
          { to: '/jobs', label: 'Find a job', icon: Search },
          { to: '/applications', label: 'My applications', icon: FileCheck2 },
          { to: '/interviews', label: 'Interviews', icon: CalendarDays },
          { to: '/notifications', label: 'Notifications', icon: Bell },
          { to: '/profile', label: 'My profile', icon: UserRound }
        ]
      : role === 'recruiter'
        ? [
            { to: '/recruiter', label: 'Overview', icon: LayoutDashboard },
            { to: '/jobs', label: 'Job postings', icon: BriefcaseBusiness },
            { to: '/applications', label: 'Applicants', icon: FileCheck2 },
            { to: '/interviews', label: 'Interviews', icon: CalendarDays },
            { to: '/notifications', label: 'Notifications', icon: Bell },
            { to: '/jobs', label: 'Company profile', icon: Building2 }
          ]
        : [
            { to: '/admin', label: 'Overview', icon: LayoutDashboard },
            { to: '/admin/users', label: 'People', icon: UserRound },
            { to: '/admin/companies', label: 'Companies', icon: Building2 },
            { to: '/admin/jobs', label: 'Job review', icon: BriefcaseBusiness },
            { to: '/admin/reports', label: 'Reports', icon: ShieldCheck },
            { to: '/admin/activity', label: 'Activity log', icon: ShieldCheck }
          ];
  function logout(event) {
    event.preventDefault();
    localStorage.removeItem('hiresphere_user');
    localStorage.removeItem('hiresphere_token');
    dispatch(clearAuth());
    window.location.assign('/login');
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to={`/${role}`}>
          <span className="brand-mark">
            <BriefcaseBusiness size={20} />
          </span>
          <span>
            hire<span>sphere</span>
          </span>
        </Link>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-links">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === `/${role}`}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {user ? (
            <>
              <div className="profile-chip">
                <div className="avatar-small">{user.name?.slice(0, 1).toUpperCase()}</div>
                <div className="profile-chip-copy">
                  <b>{user.name}</b>
                  <span>{role}</span>
                </div>
              </div>
              <a className="logout-button" href="/login" onClick={logout} aria-label="Sign out">
                <LogOut size={18} />
              </a>
            </>
          ) : (
            <Link to="/login" className="guest-login">
              Sign in to your workspace <span>→</span>
            </Link>
          )}
        </div>
      </aside>
      <main className="app-main">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span>{' '}
            <b>
              {links.find((item) => item.to === window.location.pathname)?.label || 'HireSphere'}
            </b>
          </div>
          <div className="topbar-right">
            <span className="online-indicator" /> Workspace active{' '}
            <div className="avatar-small avatar-top">{user?.name?.slice(0, 1).toUpperCase()}</div>
          </div>
        </header>
        <div className="page-wrap">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
export default Shell;
