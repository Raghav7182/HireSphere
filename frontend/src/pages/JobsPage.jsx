import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Modal from 'react-bootstrap/Modal';
import { Flag } from 'lucide-react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  X
} from 'lucide-react';
import '../styles/Jobs.css';
import '../styles/JobsExtra.css';
import '../styles/JobsDialogs.css';
import { setJobs, setSavedJobs, setJobSaved, setJobPagination } from '../redux/slices/jobsSlice';
import { setCurrentCompany } from '../redux/slices/companiesSlice';
import { API_BASE_URL as api, assetUrl } from '../config/api';

function JobsPage() {
  const user = useSelector((state) => state.auth.user);
  const token = useSelector((state) => state.auth.token);
  const jobs = useSelector((state) => state.jobs.items);
  const saved = useSelector((state) => state.jobs.savedIds);
  const company = useSelector((state) => state.companies.current);
  const dispatch = useDispatch();
  const recruiter = user?.role === 'recruiter';
  const [filters, setFilters] = useState({
    search: '',
    location: '',
    type: '',
    experience: '',
    salaryMin: '',
    salaryMax: '',
    company: ''
  });
  const [companyOptions, setCompanyOptions] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [companyForm, setCompanyForm] = useState({
    name: '',
    description: '',
    website: '',
    industry: '',
    location: ''
  });
  const [jobForm, setJobForm] = useState({
    title: '',
    description: '',
    skills: '',
    qualifications: '',
    location: '',
    jobType: 'Full-time',
    experienceLevel: 'Any',
    salaryMin: '',
    salaryMax: '',
    deadline: '',
    vacancies: 1
  });
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [showJobForm, setShowJobForm] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [reportJob, setReportJob] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [applyJob, setApplyJob] = useState(null);
  const [applying, setApplying] = useState(false);

  async function loadJobs(nextPage = page) {
    setLoading(true);
    setError('');
    try {
      if (recruiter) {
        const response = await fetch(`${api}/api/jobs/mine`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        dispatch(setJobs(data.jobs || []));
      } else if (showSaved && token) {
        const response = await fetch(`${api}/api/applications/saved`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        dispatch(setJobs(data.jobs || []));
        dispatch(setSavedJobs(data.jobs || []));
        setPages(1);
      } else {
        const params = new URLSearchParams({ page: String(nextPage), limit: '8' });
        Object.entries(filters).forEach(([key, value]) => {
          if (value) params.set(key, value);
        });
        const response = await fetch(`${api}/api/jobs?${params}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        dispatch(setJobs(data.jobs || []));
        dispatch(setJobPagination(data.pagination));
        setPages(data.pagination?.pages || 1);
      }
    } catch (err) {
      setError(err.message || 'Could not load jobs.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    loadJobs(page);
  }, [
    recruiter,
    token,
    page,
    showSaved,
    filters.search,
    filters.location,
    filters.type,
    filters.experience,
    filters.salaryMin,
    filters.salaryMax,
    filters.company,
    dispatch
  ]);
  useEffect(() => {
    async function loadCompanies() {
      try {
        const response = await fetch(`${api}/api/companies`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        setCompanyOptions(data.companies || []);
      } catch (err) {
        setError(err.message || 'Could not load companies.');
      }
    }

    loadCompanies();
  }, []);
  useEffect(() => {
    if (!token) return;
    async function loadRecruiterInfo() {
      try {
        const companyRequest = recruiter
          ? fetch(`${api}/api/companies/mine`, { headers: { Authorization: `Bearer ${token}` } })
          : Promise.resolve(null);
        const [companyRes, savedRes] = await Promise.all([
          companyRequest,
          fetch(`${api}/api/applications/saved`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        if (companyRes?.ok) {
          const data = await companyRes.json();
          dispatch(setCurrentCompany(data.company));
          if (data.company)
            setCompanyForm({
              name: data.company.name || '',
              description: data.company.description || '',
              website: data.company.website || '',
              industry: data.company.industry || '',
              location: data.company.location || ''
            });
        }
        if (savedRes.ok) {
          const data = await savedRes.json();
          dispatch(setSavedJobs(data.jobs || []));
        }
      } catch (err) {
        setError(err.message);
      }
    }
    loadRecruiterInfo();
  }, [token, recruiter, dispatch]);
  function change(event, setter, value) {
    setter({ ...value, [event.target.name]: event.target.value });
  }
  async function submitCompany(event) {
    event.preventDefault();
    setError('');
    const body = new FormData();
    Object.entries(companyForm).forEach(([key, value]) => body.append(key, value));
    const logo = event.target.logo.files[0];
    if (logo) body.append('logo', logo);
    try {
      const response = await fetch(`${api}/api/companies${company ? '/mine' : ''}`, {
        method: company ? 'PUT' : 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      dispatch(setCurrentCompany(data.company));
      setNotice('Company profile submitted for verification.');
      setShowCompanyForm(false);
    } catch (err) {
      setError(err.message);
    }
  }
  async function submitJob(event) {
    event.preventDefault();
    setError('');
    const body = {
      ...jobForm,
      skills: jobForm.skills
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      salaryMin: jobForm.salaryMin ? Number(jobForm.salaryMin) : undefined,
      salaryMax: jobForm.salaryMax ? Number(jobForm.salaryMax) : undefined,
      deadline: jobForm.deadline || undefined,
      vacancies: Number(jobForm.vacancies)
    };
    try {
      const response = await fetch(`${api}/api/jobs${editingJob ? `/${editingJob}` : ''}`, {
        method: editingJob ? 'PUT' : 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setNotice(data.message || 'Job changes saved.');
      setShowJobForm(false);
      setEditingJob(null);
      loadJobs();
    } catch (err) {
      setError(err.message);
    }
  }
  function editJob(job) {
    setEditingJob(job._id);
    setJobForm({
      ...jobForm,
      ...job,
      skills: (job.skills || []).join(', '),
      deadline: job.deadline ? new Date(job.deadline).toISOString().slice(0, 10) : ''
    });
    setShowJobForm(true);
  }
  async function closeJob(id) {
    try {
      const response = await fetch(`${api}/api/jobs/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setNotice('Job posting closed.');
      loadJobs();
    } catch (err) {
      setError(err.message);
    }
  }
  async function submitReport(event) {
    event.preventDefault();
    try {
      const response = await fetch(`${api}/api/reports`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: 'job',
          target: reportJob._id,
          reason: reportReason,
          details: reportDetails
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setNotice(data.message);
      setReportJob(null);
      setReportReason('');
      setReportDetails('');
    } catch (err) {
      setError(err.message);
    }
  }
  async function saveJob(id) {
    try {
      const response = await fetch(`${api}/api/applications/saved/${id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      dispatch(
        setJobSaved({ jobId: id, saved: data.saved, job: jobs.find((job) => job._id === id) })
      );
    } catch (err) {
      setError(err.message);
    }
  }
  async function applyForJob(id, file) {
    setApplying(true);
    try {
      const body = file ? new FormData() : undefined;
      if (file) body.append('resume', file);
      const response = await fetch(`${api}/api/applications/${id}/apply`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setNotice(data.message);
      setApplyJob(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setApplying(false);
    }
  }
  function clearFilters() {
    setFilters({
      search: '',
      location: '',
      type: '',
      experience: '',
      salaryMin: '',
      salaryMax: '',
      company: ''
    });
    setPage(1);
  }
  return (
    <div className="jobs-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">{recruiter ? 'EMPLOYER WORKSPACE' : 'OPPORTUNITY BOARD'}</span>
          <h1>
            {recruiter ? 'Your job postings' : 'Find your next role'}
            <span className="welcome-dot">.</span>
          </h1>
          <p>
            {recruiter
              ? 'Create roles, track moderation, and manage your openings.'
              : 'Thoughtful opportunities from teams looking for someone like you.'}
          </p>
        </div>
        {recruiter ? (
          <div className="title-actions">
            {!company ? (
              <button
                className="button button-primary"
                onClick={() => setShowCompanyForm(!showCompanyForm)}
              >
                <Building2 size={17} /> Create company profile
              </button>
            ) : (
              <>
                <span className={`status-badge ${company.verificationStatus}`}>
                  {company.verificationStatus} company
                </span>
                <button
                  className="button button-secondary"
                  onClick={() => setShowCompanyForm(!showCompanyForm)}
                >
                  Edit company
                </button>
                <button
                  className="button button-primary"
                  onClick={() => setShowJobForm(!showJobForm)}
                  disabled={company.verificationStatus !== 'approved'}
                >
                  <Plus size={17} /> Create a job
                </button>
              </>
            )}
          </div>
        ) : (
          user?.role === 'candidate' && (
            <button className="button button-secondary" onClick={() => setShowSaved(!showSaved)}>
              <Bookmark size={16} />
              {showSaved ? 'Browse all jobs' : 'Saved jobs'}
            </button>
          )
        )}
      </div>
      {error && <div className="form-alert error-alert">{error}</div>}
      {notice && (
        <div className="form-alert success-alert">
          {notice}
          <button onClick={() => setNotice('')}>
            <X size={14} />
          </button>
        </div>
      )}
      {showCompanyForm && (
        <section className="form-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">COMPANY PROFILE</span>
              <h3>{company ? 'Update company details' : 'Introduce your company'}</h3>
            </div>
            <button className="icon-button" onClick={() => setShowCompanyForm(false)}>
              <X size={18} />
            </button>
          </div>
          <form onSubmit={submitCompany} className="form-grid">
            <Field
              label="Company name"
              name="name"
              value={companyForm.name}
              onChange={(e) => change(e, setCompanyForm, companyForm)}
              required
            />
            <Field
              label="Industry"
              name="industry"
              value={companyForm.industry}
              onChange={(e) => change(e, setCompanyForm, companyForm)}
            />
            <Field
              label="Location"
              name="location"
              value={companyForm.location}
              onChange={(e) => change(e, setCompanyForm, companyForm)}
            />
            <Field
              label="Website"
              name="website"
              value={companyForm.website}
              onChange={(e) => change(e, setCompanyForm, companyForm)}
            />
            <label className="form-field full-span">
              Description
              <textarea
                name="description"
                value={companyForm.description}
                onChange={(e) => change(e, setCompanyForm, companyForm)}
                required
                rows="3"
              />
            </label>
            <label className="form-field full-span">
              Company logo
              <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" />
            </label>
            <button className="button button-primary">Submit for verification</button>
          </form>
        </section>
      )}
      {showJobForm && (
        <section className="form-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{editingJob ? 'EDIT ROLE' : 'NEW OPENING'}</span>
              <h3>{editingJob ? 'Update job details' : 'Build a clear job post'}</h3>
            </div>
            <button
              className="icon-button"
              onClick={() => {
                setShowJobForm(false);
                setEditingJob(null);
              }}
            >
              <X size={18} />
            </button>
          </div>
          <form onSubmit={submitJob} className="form-grid">
            <Field
              label="Job title"
              name="title"
              value={jobForm.title}
              onChange={(e) => change(e, setJobForm, jobForm)}
              required
            />
            <Field
              label="Location"
              name="location"
              value={jobForm.location}
              onChange={(e) => change(e, setJobForm, jobForm)}
              required
            />
            <Select
              label="Job type"
              name="jobType"
              value={jobForm.jobType}
              onChange={(e) => change(e, setJobForm, jobForm)}
              options={['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote']}
            />
            <Select
              label="Experience"
              name="experienceLevel"
              value={jobForm.experienceLevel}
              onChange={(e) => change(e, setJobForm, jobForm)}
              options={['Any', 'Entry', 'Mid', 'Senior']}
            />
            <Field
              label="Minimum salary"
              name="salaryMin"
              type="number"
              value={jobForm.salaryMin}
              onChange={(e) => change(e, setJobForm, jobForm)}
            />
            <Field
              label="Maximum salary"
              name="salaryMax"
              type="number"
              value={jobForm.salaryMax}
              onChange={(e) => change(e, setJobForm, jobForm)}
            />
            <Field
              label="Application deadline"
              name="deadline"
              type="date"
              value={jobForm.deadline}
              onChange={(e) => change(e, setJobForm, jobForm)}
            />
            <Field
              label="Vacancies"
              name="vacancies"
              type="number"
              value={jobForm.vacancies}
              onChange={(e) => change(e, setJobForm, jobForm)}
            />
            <label className="form-field full-span">
              Required skills <small>Separate each skill with a comma</small>
              <input
                name="skills"
                value={jobForm.skills}
                onChange={(e) => change(e, setJobForm, jobForm)}
              />
            </label>
            <label className="form-field full-span">
              Description
              <textarea
                name="description"
                value={jobForm.description}
                onChange={(e) => change(e, setJobForm, jobForm)}
                required
                rows="4"
              />
            </label>
            <label className="form-field full-span">
              Qualifications
              <textarea
                name="qualifications"
                value={jobForm.qualifications}
                onChange={(e) => change(e, setJobForm, jobForm)}
                rows="2"
              />
            </label>
            <button className="button button-primary">
              {editingJob ? 'Save changes' : 'Submit job for review'}
            </button>
          </form>
        </section>
      )}
      {!recruiter && (
        <>
          <div className="job-view-tabs">
            <button className={!showSaved ? 'selected' : ''} onClick={() => setShowSaved(false)}>
              All opportunities
            </button>
            {user?.role === 'candidate' && (
              <button className={showSaved ? 'selected' : ''} onClick={() => setShowSaved(true)}>
                Saved jobs <span>{saved.length}</span>
              </button>
            )}
          </div>
          {!showSaved && (
            <section className="job-search-box">
              <div className="search-main">
                <Search size={19} />
                <input
                  aria-label="Search jobs"
                  placeholder="Search title, company, or skill"
                  value={filters.search}
                  onChange={(e) => {
                    setFilters({ ...filters, search: e.target.value });
                    setPage(1);
                  }}
                />
              </div>
              <div className="filter-row">
                <div className="filter-label">
                  <SlidersHorizontal size={15} /> Refine your search
                </div>
                <input
                  placeholder="Location"
                  value={filters.location}
                  onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                />
                <select
                  value={filters.type}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                >
                  <option value="">Any job type</option>
                  {['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <select
                  value={filters.experience}
                  onChange={(e) => setFilters({ ...filters, experience: e.target.value })}
                >
                  <option value="">Any experience</option>
                  {['Entry', 'Mid', 'Senior', 'Any'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <select
                  value={filters.company}
                  onChange={(e) => setFilters({ ...filters, company: e.target.value })}
                >
                  <option value="">Any company</option>
                  {companyOptions.map((companyOption) => (
                    <option key={companyOption._id} value={companyOption._id}>
                      {companyOption.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Min salary"
                  value={filters.salaryMin}
                  onChange={(e) => setFilters({ ...filters, salaryMin: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Max salary"
                  value={filters.salaryMax}
                  onChange={(e) => setFilters({ ...filters, salaryMax: e.target.value })}
                />
                <button className="clear-filter" onClick={clearFilters}>
                  <X size={14} /> Clear
                </button>
              </div>
            </section>
          )}
        </>
      )}
      <div className="jobs-list-head">
        <div>
          <span className="eyebrow">{recruiter ? 'YOUR OPENINGS' : 'FRESH OPPORTUNITIES'}</span>
          <h3>{recruiter ? `${jobs.length} postings` : 'Roles to explore'}</h3>
        </div>
        {!recruiter && (
          <span className="results-count">
            Page {page} of {pages}
          </span>
        )}
      </div>
      {loading ? (
        <div className="content-card empty-state">Finding opportunities…</div>
      ) : jobs.length ? (
        <div className="jobs-grid">
          {jobs.map((job) => (
            <article className="job-card" key={job._id}>
              <div className="job-card-top">
                <div className="job-company-logo">
                  {job.company?.logo ? (
                    <img src={assetUrl(job.company.logo)} alt="" />
                  ) : (
                    job.company?.name?.slice(0, 1) || <BriefcaseBusiness size={20} />
                  )}
                </div>
                {recruiter ? (
                  <span className={`status-badge ${job.status}`}>{job.status}</span>
                ) : user?.role === 'candidate' ? (
                  <button
                    className={`save-job ${saved.includes(job._id) ? 'is-saved' : ''}`}
                    aria-label="Save job"
                    onClick={() => saveJob(job._id)}
                  >
                    <Bookmark size={18} />
                  </button>
                ) : (
                  <Link className="text-link" to="/login">
                    Sign in
                  </Link>
                )}
              </div>
              <h3>{job.title}</h3>
              <div className="job-company-name">
                {job.company?.name || 'Company'} <span>·</span> {job.company?.industry || 'Careers'}
              </div>
              <div className="job-meta">
                <span>
                  <MapPin size={14} />
                  {job.location || 'Location flexible'}
                </span>
                <span>
                  <BriefcaseBusiness size={14} />
                  {job.jobType}
                </span>
              </div>
              <p className="job-description">{job.description}</p>
              <div className="skill-tags">
                {(job.skills || []).slice(0, 4).map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
              <div className="job-card-bottom">
                <div className="salary-text">
                  {job.salaryMin || job.salaryMax
                    ? `${job.salaryMin || '—'} – ${job.salaryMax || '—'}`
                    : 'Salary not listed'}
                  <small>
                    {job.deadline
                      ? `Apply by ${new Date(job.deadline).toLocaleDateString()}`
                      : 'Posted ' + new Date(job.createdAt).toLocaleDateString()}
                  </small>
                </div>
                {!recruiter && (
                  <div className="job-candidate-actions">
                    {user?.role === 'candidate' ? (
                      <>
                        <button
                          className="button button-primary apply-button"
                          onClick={() => setApplyJob(job)}
                        >
                          Apply <ArrowRight size={15} />
                        </button>
                        <button
                          className="report-job"
                          onClick={() => setReportJob(job)}
                          title="Report this job"
                        >
                          <Flag size={14} />
                        </button>
                      </>
                    ) : (
                      <Link className="button button-primary apply-button" to="/login">
                        Apply <ArrowRight size={15} />
                      </Link>
                    )}
                  </div>
                )}
                {recruiter && (
                  <div className="recruiter-job-actions">
                    <button className="text-link" onClick={() => editJob(job)}>
                      Edit
                    </button>
                    <Link className="text-link" to={`/applications?job=${job._id}`}>
                      Applicants ({job.applicantCount || 0}) <ArrowRight size={15} />
                    </Link>
                    {job.status !== 'closed' && (
                      <button className="text-link close-job" onClick={() => closeJob(job._id)}>
                        Close
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="content-card empty-state">
          <div className="empty-icon">
            <Search size={20} />
          </div>
          <b>{recruiter ? 'No postings yet' : 'No roles match those filters'}</b>
          <span>
            {recruiter
              ? 'Submit a role once your company is verified.'
              : 'Try broadening your search or clearing your filters.'}
          </span>
        </div>
      )}
      {!recruiter && pages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            <ArrowLeft size={15} /> Previous
          </button>
          <span>
            {page} / {pages}
          </span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next <ArrowRight size={15} />
          </button>
        </div>
      )}
      <Modal
        show={Boolean(applyJob)}
        onHide={() => setApplyJob(null)}
        centered
        dialogClassName="hiresphere-modal"
      >
        <div className="feedback-modal apply-modal">
          <div className="section-heading">
            <div>
              <span className="eyebrow">APPLICATION</span>
              <h3>{applyJob?.title}</h3>
            </div>
            <button type="button" className="icon-button" onClick={() => setApplyJob(null)}>
              <X size={17} />
            </button>
          </div>
          <p className="feedback-note">
            Apply using the resume saved to your profile, or choose a different PDF for this
            application.
          </p>
          <button
            className="button button-primary report-submit"
            disabled={applying}
            onClick={() => applyForJob(applyJob?._id)}
          >
            {applying ? 'Submitting…' : 'Apply with saved resume'}
          </button>
          <label className="button button-secondary choose-resume">
            Choose another resume
            <input
              type="file"
              accept="application/pdf"
              disabled={applying}
              onChange={(e) => applyForJob(applyJob?._id, e.target.files[0])}
            />
          </label>
        </div>
      </Modal>
      <Modal
        show={Boolean(reportJob)}
        onHide={() => setReportJob(null)}
        centered
        dialogClassName="hiresphere-modal"
      >
        <form className="feedback-modal report-form" onSubmit={submitReport}>
          <div className="section-heading">
            <div>
              <span className="eyebrow">REPORT A JOB</span>
              <h3>{reportJob?.title}</h3>
            </div>
            <button type="button" className="icon-button" onClick={() => setReportJob(null)}>
              <X size={17} />
            </button>
          </div>
          <label className="form-field">
            Reason
            <select required value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
              <option value="">Choose a reason</option>
              <option>Misleading or inaccurate</option>
              <option>Discriminatory content</option>
              <option>Suspicious or fraudulent</option>
              <option>Other concern</option>
            </select>
          </label>
          <label className="form-field report-details-field">
            Details
            <textarea
              rows="3"
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
            />
          </label>
          <button className="button button-primary report-submit">Send report</button>
        </form>
      </Modal>
    </div>
  );
}
function Field({ label, ...props }) {
  return (
    <label className="form-field">
      {label}
      <input {...props} />
    </label>
  );
}
function Select({ label, options, ...props }) {
  return (
    <label className="form-field">
      {label}
      <select {...props}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
export default JobsPage;
