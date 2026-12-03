import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  BriefcaseBusiness,
  Clock3,
  FileCheck2,
  Plus,
  Send,
  Sparkles,
  UsersRound
} from 'lucide-react';
import { Link } from 'react-router-dom';
import '../styles/Dashboard.css';
import '../styles/DashboardExtra.css';
import { setJobStats } from '../redux/slices/jobsSlice';
import { setApplications } from '../redux/slices/applicationsSlice';
import { setSavedJobs } from '../redux/slices/jobsSlice';
import { API_BASE_URL as api } from '../config/api';

function Dashboard() {
  const user = useSelector((state) => state.auth.user);
  const token = useSelector((state) => state.auth.token);
  const stats = useSelector((state) => state.jobs.stats);
  const items = useSelector((state) => state.applications.items);
  const dispatch = useDispatch();
  const [profileCompletion, setProfileCompletion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const recruiter = user?.role === 'recruiter';
  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        if (recruiter) {
          const response = await fetch(`${api}/api/jobs/stats`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.message || 'Could not load dashboard');
          dispatch(setJobStats(data.stats));
        } else {
          const headers = { Authorization: `Bearer ${token}` };
          const [applicationResponse, savedResponse, profileResponse] = await Promise.all([
            fetch(`${api}/api/applications/my`, { headers }),
            fetch(`${api}/api/applications/saved`, { headers }),
            fetch(`${api}/api/users/profile`, { headers })
          ]);
          const applicationData = await applicationResponse.json();
          const savedData = await savedResponse.json();
          const profileData = await profileResponse.json();
          if (!applicationResponse.ok)
            throw new Error(applicationData.message || 'Could not load dashboard');
          dispatch(setApplications(applicationData.applications || []));
          dispatch(setSavedJobs(savedData.jobs || []));
          dispatch(
            setJobStats({
              applications: applicationData.applications?.length || 0,
              savedJobs: savedData.jobs?.length || 0
            })
          );
          setProfileCompletion(profileData.completion || 0);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [recruiter, token, dispatch]);
  const firstName = user?.name?.split(' ')[0] || 'there';
  return (
    <div className="dashboard-page">
      <div className="welcome-row">
        <div>
          <span className="eyebrow">
            {recruiter ? 'RECRUITMENT WORKSPACE' : 'CANDIDATE WORKSPACE'}
          </span>
          <h1>
            Good morning, {firstName}
            <span className="welcome-dot">.</span>
          </h1>
          <p>
            {recruiter
              ? 'Here’s how your hiring activity is moving.'
              : 'Your next opportunity is out there. Let’s find it.'}
          </p>
        </div>
        <div className="date-pill">
          <span className="date-dot" />{' '}
          {new Date().toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'short',
            day: 'numeric'
          })}
        </div>
      </div>
      {error && <div className="form-alert error-alert">{error}</div>}
      <div className="dashboard-grid">
        <section className="welcome-card">
          <div className="welcome-card-copy">
            <span className="eyebrow light">
              {recruiter ? 'YOUR HIRING OVERVIEW' : 'MAKE YOUR NEXT MOVE'}
            </span>
            <h2>
              {recruiter
                ? 'The right people are<br/>already looking.'
                : 'Small steps lead to<br/>great opportunities.'}
            </h2>
            <p>
              {recruiter
                ? 'Keep your roles clear and your process moving. Good candidates are ready to meet you.'
                : 'Keep your profile up to date and stay close to new roles that fit your skills.'}
            </p>
            <Link className="button button-white" to={recruiter ? '/jobs' : '/jobs'}>
              {recruiter ? 'Manage your roles' : 'Explore open roles'} <ArrowRight size={16} />
            </Link>
          </div>
          <div className="welcome-orbit">
            <div className="orbit-ring ring-one" />
            <div className="orbit-ring ring-two" />
            <div className="orbit-center">
              <Sparkles size={30} />
            </div>
            <span className="orbit-point point-one" />
            <span className="orbit-point point-two" />
            <span className="orbit-point point-three" />
          </div>
        </section>
        <section className="quick-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">QUICK ACCESS</span>
              <h3>Jump back in</h3>
            </div>
            <span className="heading-sparkle">
              <Sparkles size={16} />
            </span>
          </div>
          <Link className="quick-link" to="/jobs">
            <span className="quick-icon violet">
              <BriefcaseBusiness size={18} />
            </span>
            <span>
              <b>{recruiter ? 'Your job postings' : 'Discover new roles'}</b>
              <small>{recruiter ? 'Review and update roles' : 'Browse jobs matched to you'}</small>
            </span>
            <ArrowRight size={16} />
          </Link>
          <Link className="quick-link" to="/applications">
            <span className="quick-icon mint">
              <FileCheck2 size={18} />
            </span>
            <span>
              <b>{recruiter ? 'Candidate pipeline' : 'Application tracker'}</b>
              <small>
                {recruiter ? 'Review applicants by role' : 'See every application status'}
              </small>
            </span>
            <ArrowRight size={16} />
          </Link>
          <Link className="quick-link" to={recruiter ? '/jobs' : '/profile'}>
            <span className="quick-icon peach">
              <UsersRound size={18} />
            </span>
            <span>
              <b>{recruiter ? 'Company profile' : 'Your profile'}</b>
              <small>{recruiter ? 'Tell candidates about you' : 'Help recruiters know you'}</small>
            </span>
            <ArrowRight size={16} />
          </Link>
        </section>
      </div>
      <div className="stat-grid">
        {recruiter ? (
          <>
            <Stat
              icon={BriefcaseBusiness}
              label="Active roles"
              value={stats?.activeJobs}
              tone="violet"
              loading={loading}
            />
            <Stat
              icon={FileCheck2}
              label="Applications"
              value={stats?.applications}
              tone="mint"
              loading={loading}
            />
            <Stat
              icon={Clock3}
              label="Roles in review"
              value={
                stats?.totalJobs != null && stats?.activeJobs != null
                  ? stats.totalJobs - stats.activeJobs
                  : null
              }
              tone="peach"
              loading={loading}
            />
            <Stat
              icon={UsersRound}
              label="Status groups"
              value={stats?.byStatus?.length}
              tone="blue"
              loading={loading}
            />
          </>
        ) : (
          <>
            <Stat
              icon={FileCheck2}
              label="Applications sent"
              value={stats?.applications}
              tone="violet"
              loading={loading}
            />
            <Stat
              icon={Clock3}
              label="In progress"
              value={
                items.filter((item) =>
                  ['Under Review', 'Shortlisted', 'Interview Scheduled'].includes(item.status)
                ).length
              }
              tone="mint"
              loading={loading}
            />
            <Stat
              icon={BriefcaseBusiness}
              label="Saved roles"
              value={stats?.savedJobs}
              tone="peach"
              loading={loading}
            />
            <Stat
              icon={Send}
              label="Next interview"
              value={
                items.some((item) => item.status === 'Interview Scheduled') ? 'Scheduled' : '—'
              }
              tone="blue"
              loading={loading}
            />
          </>
        )}
      </div>
      {!recruiter && (
        <section className="profile-progress-card">
          <div>
            <span className="eyebrow">PROFILE COMPLETION</span>
            <h3>{profileCompletion}% complete</h3>
            <p>A few more details help the right hiring teams find you.</p>
          </div>
          <div className="progress-track">
            <span style={{ width: `${profileCompletion}%` }} />
          </div>
          <Link className="text-link" to="/profile">
            Complete your profile <ArrowRight size={15} />
          </Link>
        </section>
      )}
      <section className="content-card recent-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">{recruiter ? 'HIRING ACTIVITY' : 'YOUR JOURNEY'}</span>
            <h3>{recruiter ? 'Recent job activity' : 'Recent applications'}</h3>
          </div>
          <Link className="text-link" to={recruiter ? '/jobs' : '/applications'}>
            View all <ArrowRight size={15} />
          </Link>
        </div>
        {loading ? (
          <div className="empty-state">Loading your latest activity…</div>
        ) : recruiter ? (
          <div className="empty-state">
            <div className="empty-icon">
              <BriefcaseBusiness size={21} />
            </div>
            <b>Your hiring workspace is ready</b>
            <span>
              Company verification is required before publishing a job. Manage your postings to get
              started.
            </span>
            <Link className="text-link" to="/jobs">
              Open job postings <ArrowRight size={15} />
            </Link>
          </div>
        ) : items.length ? (
          <div className="application-list">
            {items.slice(0, 5).map((item) => (
              <div className="application-row" key={item._id}>
                <div className="company-avatar">{item.job?.company?.name?.slice(0, 1) || 'H'}</div>
                <div className="application-copy">
                  <b>{item.job?.title || 'Job posting'}</b>
                  <span>
                    {item.job?.company?.name || 'Company'} ·{' '}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <span className={`status-badge ${item.status?.toLowerCase().replaceAll(' ', '-')}`}>
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">
              <BriefcaseBusiness size={21} />
            </div>
            <b>Your next chapter starts here</b>
            <span>
              There are opportunities waiting to be discovered. Find roles that match your skills.
            </span>
            <Link className="text-link" to="/jobs">
              Browse open jobs <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
function Stat({ icon: Icon, label, value, tone, loading }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={18} />
      </div>
      <span>{label}</span>
      <strong>{loading ? '—' : (value ?? '—')}</strong>
      <small>Based on your activity</small>
    </article>
  );
}
export default Dashboard;
