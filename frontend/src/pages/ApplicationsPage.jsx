import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, BriefcaseBusiness, ChevronDown, FileText, Search } from 'lucide-react';
import '../styles/Applications.css';
import { setApplications, updateApplication } from '../redux/slices/applicationsSlice';
import { API_BASE_URL as api, assetUrl } from '../config/api';

function ApplicationsPage() {
  const user = useSelector((state) => state.auth.user);
  const token = useSelector((state) => state.auth.token);
  const applications = useSelector((state) => state.applications.items);
  const dispatch = useDispatch();
  const recruiter = user?.role === 'recruiter';
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState(new URLSearchParams(window.location.search).get('job') || '');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (recruiter) {
          const r = await fetch(`${api}/api/jobs/mine`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const d = await r.json();
          if (!r.ok) throw new Error(d.message);
          setJobs(d.jobs || []);
          if (!jobId && d.jobs?.length) setJobId(d.jobs[0]._id);
        } else {
          const r = await fetch(`${api}/api/applications/my`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const d = await r.json();
          if (!r.ok) throw new Error(d.message);
          dispatch(setApplications(d.applications || []));
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [recruiter, token, dispatch]);
  useEffect(() => {
    if (!recruiter || !jobId) return;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (statusFilter) params.set('status', statusFilter);
        if (skillFilter.trim()) params.set('skill', skillFilter.trim());
        if (experienceFilter.trim()) params.set('experience', experienceFilter.trim());
        const r = await fetch(`${api}/api/applications/job/${jobId}?${params}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.message);
        dispatch(setApplications(d.applications || []));
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [recruiter, jobId, statusFilter, skillFilter, experienceFilter, token, dispatch]);
  async function changeStatus(id, status, notes) {
    try {
      const r = await fetch(`${api}/api/applications/${id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...(notes !== undefined ? { notes } : {}) })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      dispatch(updateApplication(d.application));
      if (notes === undefined) setNotice(`Application moved to ${status}.`);
    } catch (e) {
      setError(e.message);
    }
  }
  async function openResume(event, resume) {
    event.preventDefault();
    const filename = resume.split('/').pop();
    const openedWindow = window.open('', '_blank');

    try {
      const response = await fetch(`${api}/api/files/resume/${encodeURIComponent(filename)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Could not open this resume.');
      }

      let fileUrl;
      if (response.headers.get('content-type')?.includes('application/pdf')) {
        fileUrl = URL.createObjectURL(await response.blob());
      } else {
        const data = await response.json();
        fileUrl = data.signedUrl;
      }
      if (!fileUrl) throw new Error('Could not open this resume.');

      if (openedWindow) {
        openedWindow.opener = null;
        openedWindow.location.href = fileUrl;
      } else {
        window.location.href = fileUrl;
      }
    } catch (e) {
      openedWindow?.close();
      setError(e.message);
    }
  }
  const visible = applications.filter((app) => {
    const text =
      `${app.candidate?.name || app.job?.title || ''} ${app.job?.company?.name || ''}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (!statusFilter || app.status === statusFilter);
  });
  return (
    <div className="applications-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">{recruiter ? 'TALENT PIPELINE' : 'APPLICATION TRACKER'}</span>
          <h1>
            {recruiter ? 'Applicants' : 'My applications'}
            <span className="welcome-dot">.</span>
          </h1>
          <p>
            {recruiter
              ? 'Keep candidate conversations moving with clear, thoughtful updates.'
              : 'Every application, all in one place.'}
          </p>
        </div>
      </div>
      {error && <div className="form-alert error-alert">{error}</div>}
      {notice && <div className="form-alert success-alert">{notice}</div>}
      <div className="application-controls">
        <div className="application-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={recruiter ? 'Search candidate names' : 'Search job titles or companies'}
          />
        </div>
        {recruiter && (
          <>
            <div className="application-search applicant-filter">
              <input
                value={skillFilter}
                onChange={(event) => setSkillFilter(event.target.value)}
                placeholder="Filter by skill"
                aria-label="Filter applicants by skill"
              />
            </div>
            <div className="application-search applicant-filter">
              <input
                value={experienceFilter}
                onChange={(event) => setExperienceFilter(event.target.value)}
                placeholder="Filter by experience keywords"
                aria-label="Filter applicants by experience"
              />
            </div>
          </>
        )}
        {recruiter && (
          <label className="select-wrap">
            <BriefcaseBusiness size={15} />
            <select value={jobId} onChange={(e) => setJobId(e.target.value)}>
              <option value="">Select a job</option>
              {jobs.map((job) => (
                <option key={job._id} value={job._id}>
                  {job.title}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </label>
        )}
        <label className="select-wrap">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {[
              'Applied',
              'Under Review',
              'Shortlisted',
              'Interview Scheduled',
              'Selected',
              'Rejected'
            ].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
      </div>
      <section className="content-card applications-table-card">
        <div className="table-heading">
          <div>
            <span className="eyebrow">APPLICATIONS</span>
            <h3>
              {visible.length} {visible.length === 1 ? 'record' : 'records'}
            </h3>
          </div>
          <span className="table-updated">Updated live</span>
        </div>
        <div className="applications-table-wrap">
          <table className="applications-table">
            <thead>
              <tr>
                <th>{recruiter ? 'CANDIDATE' : 'ROLE'}</th>
                <th>{recruiter ? 'ROLE' : 'COMPANY'}</th>
                <th>APPLIED</th>
                <th>STATUS</th>
                {recruiter && <th>ACTION</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="table-empty">
                    Loading applications…
                  </td>
                </tr>
              ) : (
                visible.map((app) => (
                  <tr key={app._id}>
                    <td>
                      <div className="table-person">
                        <span className="company-avatar">
                          {(recruiter ? app.candidate?.name : app.job?.title)?.slice(0, 1) || 'H'}
                        </span>
                        <span>
                          <b>{recruiter ? app.candidate?.name : app.job?.title}</b>
                          <small>{recruiter ? app.candidate?.email : app.job?.jobType}</small>
                        </span>
                      </div>
                      {recruiter && app.resume && (
                        <a
                          className="resume-link"
                          href={assetUrl(app.resume)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(event) => openResume(event, app.resume)}
                        >
                          <FileText size={13} /> Resume
                        </a>
                      )}
                    </td>
                    <td>{recruiter ? app.job?.title : app.job?.company?.name || 'Company'}</td>
                    <td>
                      {new Date(app.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </td>
                    <td>
                      <span
                        className={`status-badge ${app.status?.toLowerCase().replaceAll(' ', '-')}`}
                      >
                        {app.status}
                      </span>
                      {!recruiter && app.statusHistory?.length > 0 && (
                        <details className="application-history">
                          <summary>Status history</summary>
                          <ol>
                            {app.statusHistory.map((entry, index) => (
                              <li key={`${entry.status}-${entry.changedAt || index}`}>
                                <b>{entry.status}</b>
                                <small>
                                  {entry.changedAt
                                    ? new Date(entry.changedAt).toLocaleString()
                                    : 'Date unavailable'}
                                </small>
                              </li>
                            ))}
                          </ol>
                        </details>
                      )}
                    </td>
                    {recruiter && (
                      <td>
                        <select
                          className="status-select"
                          value={app.status}
                          onChange={(e) => changeStatus(app._id, e.target.value)}
                        >
                          {[
                            'Applied',
                            'Under Review',
                            'Shortlisted',
                            'Interview Scheduled',
                            'Selected',
                            'Rejected'
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && !visible.length && (
          <div className="empty-state compact-empty">
            <div className="empty-icon">
              <BriefcaseBusiness size={20} />
            </div>
            <b>{recruiter ? 'No applicants for this role yet' : 'No applications found'}</b>
            <span>
              {recruiter
                ? 'New candidates will appear here when they apply.'
                : 'Browse roles and send your first application.'}
            </span>
            <a href={recruiter ? '/jobs' : '/jobs'} className="text-link">
              {recruiter ? 'Manage jobs' : 'Find a role'} <ArrowRight size={15} />
            </a>
          </div>
        )}
      </section>
    </div>
  );
}
export default ApplicationsPage;
