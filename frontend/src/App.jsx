import { Navigate, Route, Routes } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import JobsPage from './pages/JobsPage';
import ProfilePage from './pages/ProfilePage';
import ApplicationsPage from './pages/ApplicationsPage';
import InterviewsPage from './pages/InterviewsPage';
import NotificationsPage from './pages/NotificationsPage';
import AdminPage from './pages/AdminPage';
import Shell from './components/Shell';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/jobs" replace />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
      <Route path="/reset-password/:token" element={<AuthPage mode="reset" />} />
      <Route element={<Shell />}>
        <Route path="/jobs" element={<JobsPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/candidate" element={<ProtectedRoute roles={['candidate']} />}>
            <Route index element={<Dashboard />} />
          </Route>
          <Route path="/recruiter" element={<ProtectedRoute roles={['recruiter']} />}>
            <Route index element={<Dashboard />} />
          </Route>
          <Route path="/admin" element={<ProtectedRoute roles={['admin']} />}>
            <Route index element={<AdminPage section="overview" />} />
          </Route>
          <Route path="/admin/users" element={<ProtectedRoute roles={['admin']} />}>
            <Route index element={<AdminPage section="users" />} />
          </Route>
          <Route path="/admin/companies" element={<ProtectedRoute roles={['admin']} />}>
            <Route index element={<AdminPage section="companies" />} />
          </Route>
          <Route path="/admin/jobs" element={<ProtectedRoute roles={['admin']} />}>
            <Route index element={<AdminPage section="jobs" />} />
          </Route>
          <Route path="/admin/reports" element={<ProtectedRoute roles={['admin']} />}>
            <Route index element={<AdminPage section="reports" />} />
          </Route>
          <Route path="/admin/activity" element={<ProtectedRoute roles={['admin']} />}>
            <Route index element={<AdminPage section="activity" />} />
          </Route>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/interviews" element={<InterviewsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
export default App;
