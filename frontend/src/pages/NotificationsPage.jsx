import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bell,
  BellRing,
  CheckCheck,
  FileCheck2,
  CalendarDays,
  Building2,
  Circle
} from 'lucide-react';
import '../styles/Notifications.css';
import {
  markAllNotificationsRead,
  setNotifications,
  updateNotification
} from '../redux/slices/notificationsSlice';
import { API_BASE_URL as api } from '../config/api';
function NotificationsPage() {
  const token = useSelector((state) => state.auth.token);
  const notifications = useSelector((state) => state.notifications.items);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    async function load() {
      try {
        const r = await fetch(`${api}/api/notifications`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.message);
        dispatch(setNotifications(d.notifications || []));
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token, dispatch]);
  async function markRead(id) {
    try {
      const r = await fetch(`${api}/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      dispatch(updateNotification(d.notification));
    } catch (e) {
      setError(e.message);
    }
  }
  async function markAll() {
    try {
      const r = await fetch(`${api}/api/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      dispatch(markAllNotificationsRead());
    } catch (e) {
      setError(e.message);
    }
  }
  const unread = notifications.filter((n) => !n.read).length;
  const icons = {
    application: FileCheck2,
    application_status: FileCheck2,
    interview: CalendarDays,
    company: Building2
  };
  return (
    <div className="notifications-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">STAY IN THE LOOP</span>
          <h1>
            Notifications<span className="welcome-dot">.</span>
          </h1>
          <p>Important updates from your HireSphere workspace.</p>
        </div>
        {unread > 0 && (
          <button className="button button-secondary" onClick={markAll}>
            <CheckCheck size={16} /> Mark all read
          </button>
        )}
      </div>
      {error && <div className="form-alert error-alert">{error}</div>}
      <section className="content-card notifications-card">
        <div className="notification-heading">
          <div>
            <span className="eyebrow">YOUR INBOX</span>
            <h3>Recent updates</h3>
          </div>
          <span className="unread-count">{unread} unread</span>
        </div>
        {loading ? (
          <div className="empty-state">Loading notifications…</div>
        ) : notifications.length ? (
          <div className="notification-list">
            {notifications.map((item) => {
              const Icon = icons[item.type] || Bell;
              return (
                <article className={`notification-row ${item.read ? 'read' : ''}`} key={item._id}>
                  <span className={`notification-icon ${item.type}`}>
                    <Icon size={17} />
                  </span>
                  <div className="notification-copy">
                    <b>{item.message}</b>
                    <span>
                      {new Date(item.createdAt).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </span>
                  </div>
                  {!item.read && (
                    <>
                      <Circle className="unread-dot" size={8} fill="currentColor" />
                      <button
                        className="mark-read"
                        onClick={() => markRead(item._id)}
                        aria-label="Mark as read"
                      >
                        <CheckCheck size={16} />
                      </button>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">
              <BellRing size={20} />
            </div>
            <b>You’re all caught up</b>
            <span>We’ll let you know when there’s an update.</span>
          </div>
        )}
      </section>
    </div>
  );
}
export default NotificationsPage;
