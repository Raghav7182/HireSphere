import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Activity,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  Check,
  Clock3,
  ShieldCheck,
  UsersRound,
  X
} from 'lucide-react';
import '../styles/Admin.css';
import { setJobs } from '../redux/slices/jobsSlice';
import { setCompanies } from '../redux/slices/companiesSlice';
import { API_BASE_URL as api } from '../config/api';
function AdminPage({ section }) {
  const token = useSelector((state) => state.auth.token);
  const companies = useSelector((state) => state.companies.items);
  const jobs = useSelector((state) => state.jobs.items);
  const dispatch = useDispatch();
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      let endpoint = '/api/admin/dashboard';
      if (section === 'users')
        endpoint = `/api/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`;
      if (section === 'companies') endpoint = '/api/admin/companies';
      if (section === 'jobs') endpoint = '/api/admin/jobs';
      if (section === 'reports') endpoint = '/api/reports';
      if (section === 'activity') endpoint = '/api/admin/activity';
      try {
        const r = await fetch(`${api}${endpoint}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.message);
        setData(d);
        if (section === 'companies') dispatch(setCompanies(d.companies || []));
        if (section === 'jobs') dispatch(setJobs(d.jobs || []));
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [section, token, search, dispatch]);
  async function action(path, body, message) {
    try {
      const r = await fetch(`${api}${path}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      setNotice(message);
      setData({ ...data });
      window.location.reload();
    } catch (e) {
      setError(e.message);
    }
  }
  const title = {
    overview: 'Platform overview',
    users: 'People on HireSphere',
    companies: 'Company verification',
    jobs: 'Job moderation',
    reports: 'Reported content',
    activity: 'Platform activity'
  }[section];
  return (
    <div className="admin-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>
            {title}
            <span className="welcome-dot">.</span>
          </h1>
          <p>Keep the marketplace safe, clear, and useful for everyone.</p>
        </div>
        {section === 'users' && (
          <div className="application-search admin-search">
            <UsersRound size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email"
            />
          </div>
        )}
      </div>
      {error && <div className="form-alert error-alert">{error}</div>}
      {notice && <div className="form-alert success-alert">{notice}</div>}
      {section === 'overview' && (
        <>
          {loading ? (
            <div className="content-card empty-state">Loading platform overview…</div>
          ) : (
            <>
              <div className="admin-stat-grid">
                <AdminStat icon={UsersRound} label="Registered users" value={data.stats?.users} />
                <AdminStat icon={Building2} label="Companies" value={data.stats?.companies} />
                <AdminStat icon={BriefcaseBusiness} label="Job postings" value={data.stats?.jobs} />
                <AdminStat icon={Activity} label="Applications" value={data.stats?.applications} />
              </div>
              <div className="admin-review-grid">
                <section className="content-card review-card">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">NEEDS ATTENTION</span>
                      <h3>Waiting for review</h3>
                    </div>
                    <Clock3 size={18} />
                  </div>
                  <div className="review-count-row">
                    <span>Company verifications</span>
                    <b>{data.stats?.pendingCompanies ?? 0}</b>
                  </div>
                  <div className="review-count-row">
                    <span>Job postings</span>
                    <b>{data.stats?.pendingJobs ?? 0}</b>
                  </div>
                  <p className="admin-card-note">
                    Review requests promptly so recruiters and candidates can keep moving.
                  </p>
                </section>
                <ActivityList logs={data.recentActivity || []} loading={loading} />
              </div>
              <div className="admin-analytics-grid">
                <section className="content-card admin-analytics-card">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">HIRING PIPELINE</span>
                      <h3>Applications by stage</h3>
                    </div>
                    <b>{data.stats?.selectionRate ?? 0}% selected</b>
                  </div>
                  <MetricRows
                    items={data.stats?.applicationsByStatus || []}
                    label={(item) => item._id}
                  />
                </section>
                <section className="content-card admin-analytics-card">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">LAST SIX MONTHS</span>
                      <h3>Application activity</h3>
                    </div>
                    <Activity size={17} />
                  </div>
                  <MetricRows
                    items={data.stats?.applicationsByMonth || []}
                    label={(item) =>
                      new Date(`${item._id}-01T00:00:00`).toLocaleDateString(undefined, {
                        month: 'short',
                        year: 'numeric'
                      })
                    }
                  />
                </section>
                <section className="content-card admin-analytics-card">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">MOST APPLIED</span>
                      <h3>Top jobs</h3>
                    </div>
                    <BriefcaseBusiness size={17} />
                  </div>
                  <MetricRows
                    items={data.stats?.applicationsByJob || []}
                    label={(item) => item.title}
                  />
                </section>
              </div>
            </>
          )}
        </>
      )}
      {section === 'users' && (
        <DataTable
          title="User accounts"
          columns={['PERSON', 'ROLE', 'STATUS', 'JOINED', 'ACTION']}
          loading={loading}
          empty="No matching accounts"
          rows={(data.users || []).map((item) => (
            <tr key={item._id}>
              <td>
                <div className="table-person">
                  <span className="company-avatar">{item.name?.slice(0, 1)}</span>
                  <span>
                    <b>{item.name}</b>
                    <small>{item.email}</small>
                  </span>
                </div>
              </td>
              <td className="capitalize">{item.role}</td>
              <td>
                <span className={`status-badge ${item.isActive ? 'active' : 'rejected'}`}>
                  {item.isActive ? 'Active' : 'Deactivated'}
                </span>
              </td>
              <td>{new Date(item.createdAt).toLocaleDateString()}</td>
              <td>
                <button
                  className={`button ${item.isActive ? 'button-secondary' : 'button-primary'} admin-action`}
                  onClick={() =>
                    action(
                      `/api/admin/users/${item._id}/status`,
                      { isActive: !item.isActive },
                      'Account status updated'
                    )
                  }
                >
                  {item.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </td>
            </tr>
          ))}
        />
      )}
      {section === 'companies' && (
        <DataTable
          title="Company accounts"
          columns={['COMPANY', 'RECRUITER', 'INDUSTRY', 'STATUS', 'REVIEW']}
          loading={loading}
          empty="No companies have registered"
          rows={companies.map((item) => (
            <tr key={item._id}>
              <td>
                <div className="table-person">
                  <span className="company-avatar">{item.name?.slice(0, 1)}</span>
                  <span>
                    <b>{item.name}</b>
                    <small>{item.location || 'Location not provided'}</small>
                  </span>
                </div>
              </td>
              <td>
                {item.recruiter?.name}
                <small className="table-subline">{item.recruiter?.email}</small>
              </td>
              <td>{item.industry || '—'}</td>
              <td>
                <span className={`status-badge ${item.verificationStatus}`}>
                  {item.verificationStatus}
                </span>
              </td>
              <td>
                {item.verificationStatus === 'pending' ? (
                  <div className="review-actions">
                    <button
                      aria-label="Approve company"
                      onClick={() =>
                        action(
                          `/api/companies/${item._id}/review`,
                          { status: 'approved' },
                          'Company approved'
                        )
                      }
                    >
                      <Check size={16} />
                    </button>
                    <button
                      aria-label="Reject company"
                      onClick={() =>
                        action(
                          `/api/companies/${item._id}/review`,
                          { status: 'rejected' },
                          'Company rejected'
                        )
                      }
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <span className="table-subline">Reviewed</span>
                )}
              </td>
            </tr>
          ))}
        />
      )}
      {section === 'jobs' && (
        <DataTable
          title="Job postings"
          columns={['ROLE', 'COMPANY', 'RECRUITER', 'STATUS', 'REVIEW']}
          loading={loading}
          empty="No job postings yet"
          rows={jobs.map((item) => (
            <tr key={item._id}>
              <td>
                <b>{item.title}</b>
                <small className="table-subline">
                  {item.location} · {item.jobType}
                </small>
              </td>
              <td>{item.company?.name}</td>
              <td>
                {item.recruiter?.name}
                <small className="table-subline">{item.recruiter?.email}</small>
              </td>
              <td>
                <span className={`status-badge ${item.status}`}>{item.status}</span>
              </td>
              <td>
                {item.status === 'pending' ? (
                  <div className="review-actions">
                    <button
                      aria-label="Approve job"
                      onClick={() =>
                        action(`/api/jobs/${item._id}/review`, { status: 'active' }, 'Job approved')
                      }
                    >
                      <Check size={16} />
                    </button>
                    <button
                      aria-label="Reject job"
                      onClick={() =>
                        action(
                          `/api/jobs/${item._id}/review`,
                          { status: 'rejected' },
                          'Job rejected'
                        )
                      }
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <span className="table-subline">Reviewed</span>
                )}
              </td>
            </tr>
          ))}
        />
      )}
      {section === 'reports' && (
        <DataTable
          title="User-submitted reports"
          columns={['REPORT', 'REPORTED ITEM', 'SUBMITTED BY', 'STATUS', 'REVIEW']}
          loading={loading}
          empty="No reports have been submitted"
          rows={(data.reports || []).map((item) => (
            <tr key={item._id}>
              <td>
                <b>{item.reason}</b>
                <small className="table-subline">{item.details || 'No extra details'}</small>
              </td>
              <td className="capitalize">
                {item.targetType} · {item.target}
              </td>
              <td>
                {item.reporter?.name}
                <small className="table-subline">{item.reporter?.email}</small>
              </td>
              <td>
                <span className={`status-badge ${item.status}`}>{item.status}</span>
              </td>
              <td>
                {item.status === 'open' ? (
                  <div className="review-actions">
                    <button
                      aria-label="Mark report reviewed"
                      onClick={() =>
                        action(
                          `/api/reports/${item._id}`,
                          { status: 'reviewed' },
                          'Report marked as reviewed'
                        )
                      }
                    >
                      <Check size={16} />
                    </button>
                    <button
                      aria-label="Dismiss report"
                      onClick={() =>
                        action(
                          `/api/reports/${item._id}`,
                          { status: 'dismissed' },
                          'Report dismissed'
                        )
                      }
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <span className="table-subline">Reviewed</span>
                )}
              </td>
            </tr>
          ))}
        />
      )}
      {section === 'activity' && (
        <section className="content-card activity-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">AUDIT HISTORY</span>
              <h3>Recent platform actions</h3>
            </div>
            <ShieldCheck size={18} />
          </div>
          <ActivityList logs={data.logs || []} loading={loading} />
        </section>
      )}
    </div>
  );
}
function AdminStat({ icon: Icon, label, value }) {
  return (
    <article className="admin-stat-card">
      <span className="admin-stat-icon">
        <Icon size={19} />
      </span>
      <small>{label}</small>
      <b>{value ?? '—'}</b>
      <span className="admin-stat-caption">Current platform total</span>
    </article>
  );
}
function MetricRows({ items, label }) {
  if (!items.length) return <p className="admin-card-note">No application data yet.</p>;

  return (
    <div className="admin-metric-list">
      {items.map((item) => (
        <div className="admin-metric-row" key={item._id || item.jobId}>
          <span>{label(item)}</span>
          <b>{item.count}</b>
        </div>
      ))}
    </div>
  );
}
function DataTable({ title, columns, rows, loading, empty }) {
  return (
    <section className="content-card admin-table-card">
      <div className="table-heading">
        <div>
          <span className="eyebrow">PLATFORM RECORDS</span>
          <h3>{title}</h3>
        </div>
        <span className="table-updated">Live data</span>
      </div>
      <div className="applications-table-wrap">
        <table className="applications-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="table-empty" colSpan={columns.length}>
                  Loading records…
                </td>
              </tr>
            ) : rows.length ? (
              rows
            ) : (
              <tr>
                <td className="table-empty" colSpan={columns.length}>
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function ActivityList({ logs, loading }) {
  return (
    <section className="content-card admin-activity">
      <div className="section-heading">
        <div>
          <span className="eyebrow">RECENT ACTIVITY</span>
          <h3>What’s happening</h3>
        </div>
        <Activity size={17} />
      </div>
      {loading ? (
        <div className="empty-state compact-empty">Loading activity…</div>
      ) : logs.length ? (
        <div className="activity-list">
          {logs.slice(0, 10).map((log) => (
            <div className="activity-row" key={log._id}>
              <span className="activity-point" />
              <div>
                <b>{log.action}</b>
                <span>
                  {log.user?.name || 'System'} · {log.user?.role || 'service'}
                </span>
              </div>
              <time>
                {new Date(log.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric'
                })}
              </time>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state compact-empty">
          <span>No activity yet.</span>
        </div>
      )}
    </section>
  );
}
export default AdminPage;
