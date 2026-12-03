import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import Modal from 'react-bootstrap/Modal';
import { CalendarDays, Check, Clock3, MapPin, Video, X } from 'lucide-react';
import '../styles/Interviews.css';
import '../styles/InterviewsModal.css';
import { API_BASE_URL as api } from '../config/api';

function InterviewsPage() {
  const user = useSelector((state) => state.auth.user);
  const token = useSelector((state) => state.auth.token);
  const recruiter = user?.role === 'recruiter';
  const [interviews, setInterviews] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    application: '',
    date: '',
    time: '',
    type: 'Video',
    meetingLink: '',
    location: '',
    round: 1
  });
  const [feedback, setFeedback] = useState(null);
  const [reschedule, setReschedule] = useState(null);
  useEffect(() => {
    async function load() {
      try {
        const r = await fetch(`${api}/api/interviews/my`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.message);
        setInterviews(d.interviews || []);
        if (recruiter) {
          const jr = await fetch(`${api}/api/jobs/mine`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const jd = await jr.json();
          setJobs(jd.jobs || []);
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token, recruiter]);
  async function loadApplicants(jobId) {
    if (!jobId) {
      setApplications([]);
      return;
    }
    try {
      const r = await fetch(`${api}/api/applications/job/${jobId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      setApplications(d.applications || []);
    } catch (e) {
      setError(e.message);
    }
  }
  async function schedule(e) {
    e.preventDefault();
    setError('');
    try {
      const r = await fetch(`${api}/api/interviews`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      setInterviews([d.interview, ...interviews]);
      setNotice('Interview scheduled and candidate notified.');
      setShowForm(false);
    } catch (e) {
      setError(e.message);
    }
  }
  async function updateInterview(id, status) {
    try {
      const r = await fetch(`${api}/api/interviews/${id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      setInterviews(interviews.map((item) => (item._id === id ? d.interview : item)));
      setNotice(status === 'cancelled' ? 'Interview cancelled.' : 'Interview updated.');
    } catch (e) {
      setError(e.message);
    }
  }
  async function saveReschedule(event) {
    event.preventDefault();
    try {
      const r = await fetch(`${api}/api/interviews/${reschedule.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: reschedule.date, time: reschedule.time })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      setInterviews(interviews.map((item) => (item._id === d.interview._id ? d.interview : item)));
      setNotice('Interview rescheduled and candidate notified.');
      setReschedule(null);
    } catch (e) {
      setError(e.message);
    }
  }
  async function loadFeedback(interview) {
    try {
      const r = await fetch(`${api}/api/feedback/${interview._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      if (!recruiter && !d.feedback) {
        setNotice('No feedback has been shared for this interview yet.');
        return;
      }
      setFeedback({
        interview,
        readOnly: !recruiter,
        values: d.feedback || {
          technicalKnowledge: 0,
          problemSolving: 0,
          communication: 0,
          practicalSkills: 0,
          confidence: 0,
          comments: ''
        }
      });
    } catch (e) {
      setError(e.message);
    }
  }
  async function saveFeedback(e) {
    e.preventDefault();
    try {
      const r = await fetch(`${api}/api/feedback`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...feedback.values, interview: feedback.interview._id })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      setNotice(`Evaluation saved with a score of ${d.feedback.totalScore}/100.`);
      setFeedback(null);
    } catch (e) {
      setError(e.message);
    }
  }
  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }
  const future = interviews.filter(
    (i) => i.status === 'scheduled' && new Date(i.date) >= new Date()
  );
  return (
    <div className="interviews-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">
            {recruiter ? 'MEET YOUR CANDIDATES' : 'YOUR UPCOMING CONVERSATIONS'}
          </span>
          <h1>
            Interviews<span className="welcome-dot">.</span>
          </h1>
          <p>Every good match starts with a conversation.</p>
        </div>
        {recruiter && (
          <button className="button button-primary" onClick={() => setShowForm(!showForm)}>
            <CalendarDays size={16} /> Schedule interview
          </button>
        )}
      </div>
      {error && <div className="form-alert error-alert">{error}</div>}
      {notice && (
        <div className="form-alert success-alert">
          <Check size={15} />
          {notice}
          <button onClick={() => setNotice('')}>
            <X size={14} />
          </button>
        </div>
      )}
      {showForm && recruiter && (
        <section className="form-card interview-form-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">NEW INTERVIEW</span>
              <h3>Set up a conversation</h3>
            </div>
            <button className="icon-button" onClick={() => setShowForm(false)}>
              <X size={17} />
            </button>
          </div>
          <form onSubmit={schedule} className="form-grid">
            <label className="form-field">
              Job
              <select
                required
                value={form.jobId || ''}
                onChange={(e) => {
                  setForm({ ...form, jobId: e.target.value, application: '' });
                  loadApplicants(e.target.value);
                }}
              >
                <option value="">Select a job</option>
                {jobs.map((job) => (
                  <option value={job._id} key={job._id}>
                    {job.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              Candidate application
              <select required name="application" value={form.application} onChange={change}>
                <option value="">Select a candidate</option>
                {applications.map((app) => (
                  <option value={app._id} key={app._id}>
                    {app.candidate?.name} · {app.status}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              Date
              <input
                type="date"
                name="date"
                min={new Date().toISOString().slice(0, 10)}
                value={form.date}
                onChange={change}
                required
              />
            </label>
            <label className="form-field">
              Time
              <input type="time" name="time" value={form.time} onChange={change} required />
            </label>
            <label className="form-field">
              Interview type
              <select name="type" value={form.type} onChange={change}>
                <option>Video</option>
                <option>Phone</option>
                <option>In-person</option>
              </select>
            </label>
            <label className="form-field">
              Round
              <input type="number" min="1" name="round" value={form.round} onChange={change} />
            </label>
            {form.type === 'Video' ? (
              <label className="form-field full-span">
                Meeting link
                <input
                  type="url"
                  name="meetingLink"
                  value={form.meetingLink}
                  onChange={change}
                  required
                  placeholder="https://…"
                />
              </label>
            ) : (
              form.type === 'In-person' && (
                <label className="form-field full-span">
                  Location
                  <input name="location" value={form.location} onChange={change} required />
                </label>
              )
            )}
            <button className="button button-primary">Schedule and notify</button>
          </form>
        </section>
      )}
      <div className="interview-summary">
        <div>
          <span className="eyebrow">COMING UP</span>
          <strong>{loading ? '—' : future.length}</strong>
          <small>scheduled conversations</small>
        </div>
        <div>
          <span className="interview-summary-icon">
            <CalendarDays size={19} />
          </span>
          <p>Take a moment to prepare. A little care goes a long way in every conversation.</p>
        </div>
      </div>
      <div className="interview-list-heading">
        <div>
          <span className="eyebrow">YOUR CALENDAR</span>
          <h3>Interview schedule</h3>
        </div>
        <span className="results-count">{interviews.length} total</span>
      </div>
      {loading ? (
        <div className="content-card empty-state">Loading your interviews…</div>
      ) : interviews.length ? (
        <div className="interview-list">
          {interviews.map((item) => (
            <article className="interview-card" key={item._id}>
              <div className="interview-date">
                <b>{new Date(item.date).toLocaleDateString(undefined, { day: '2-digit' })}</b>
                <span>{new Date(item.date).toLocaleDateString(undefined, { month: 'short' })}</span>
                <small>
                  {new Date(item.date).toLocaleDateString(undefined, { weekday: 'short' })}
                </small>
              </div>
              <div className="interview-main">
                <div className="interview-main-heading">
                  <div>
                    <h3>{item.application?.job?.title || 'Interview'}</h3>
                    <span>
                      {recruiter
                        ? item.application?.candidate?.name
                        : item.application?.job?.company?.name}{' '}
                      · Round {item.round}
                    </span>
                  </div>
                  <span className={`status-badge ${item.status}`}>{item.status}</span>
                </div>
                <div className="interview-details">
                  <span>
                    <Clock3 size={15} />
                    {item.time}
                  </span>
                  <span>
                    {item.type === 'Video' ? <Video size={15} /> : <MapPin size={15} />}{' '}
                    {item.type === 'Video' ? 'Video call' : item.type}
                  </span>
                  {item.location && (
                    <span>
                      <MapPin size={15} />
                      {item.location}
                    </span>
                  )}
                </div>
                {item.meetingLink && (
                  <a
                    className="meeting-link"
                    href={item.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open meeting link <Video size={14} />
                  </a>
                )}
              </div>
              {recruiter && (
                <div className="interview-actions">
                  <button className="button button-secondary" onClick={() => loadFeedback(item)}>
                    Evaluate
                  </button>
                  {item.status === 'scheduled' && (
                    <>
                      <button
                        className="button button-secondary"
                        onClick={() =>
                          setReschedule({
                            id: item._id,
                            date: new Date(item.date).toISOString().slice(0, 10),
                            time: item.time
                          })
                        }
                      >
                        Reschedule
                      </button>
                      <button
                        className="icon-button danger"
                        onClick={() => updateInterview(item._id, 'cancelled')}
                        aria-label="Cancel interview"
                      >
                        <X size={16} />
                      </button>
                    </>
                  )}
                </div>
              )}
              {!recruiter && (
                <div className="interview-actions">
                  <button className="button button-secondary" onClick={() => loadFeedback(item)}>
                    View feedback
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="content-card empty-state">
          <div className="empty-icon">
            <CalendarDays size={20} />
          </div>
          <b>No interviews scheduled</b>
          <span>
            {recruiter
              ? 'Schedule an interview from a candidate’s application.'
              : 'When a recruiter schedules an interview, you’ll see the details here.'}
          </span>
        </div>
      )}
      <Modal
        show={Boolean(feedback)}
        onHide={() => setFeedback(null)}
        centered
        dialogClassName="hiresphere-modal"
      >
        <form
          className="feedback-modal"
          onSubmit={feedback?.readOnly ? (event) => event.preventDefault() : saveFeedback}
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                {feedback?.readOnly ? 'SHARED FEEDBACK' : 'INTERVIEW EVALUATION'}
              </span>
              <h3>Round {feedback?.interview.round} feedback</h3>
            </div>
            <button type="button" className="icon-button" onClick={() => setFeedback(null)}>
              <X size={17} />
            </button>
          </div>
          <p className="feedback-note">Rate each area against its maximum score.</p>
          {feedback &&
            [
              ['technicalKnowledge', 'Technical knowledge', 30],
              ['problemSolving', 'Problem solving', 25],
              ['communication', 'Communication', 20],
              ['practicalSkills', 'Practical skills', 15],
              ['confidence', 'Confidence & approach', 10]
            ].map(([key, label, max]) => (
              <label className="score-row" key={key}>
                <span>
                  {label}
                  <small> / {max}</small>
                </span>
                <input
                  type="number"
                  min="0"
                  max={max}
                  value={feedback.values[key] ?? 0}
                  readOnly={feedback.readOnly}
                  onChange={(e) =>
                    setFeedback({
                      ...feedback,
                      values: { ...feedback.values, [key]: Number(e.target.value) }
                    })
                  }
                />
              </label>
            ))}
          <label className="form-field">
            Remarks
            <textarea
              value={feedback?.values.comments || ''}
              readOnly={feedback?.readOnly}
              onChange={(e) =>
                setFeedback({
                  ...feedback,
                  values: { ...feedback.values, comments: e.target.value }
                })
              }
              rows="3"
            />
          </label>
          <div className="feedback-total">
            Total score{' '}
            <b>
              {feedback &&
                [
                  'technicalKnowledge',
                  'problemSolving',
                  'communication',
                  'practicalSkills',
                  'confidence'
                ].reduce((sum, key) => sum + Number(feedback.values[key] || 0), 0)}{' '}
              / 100
            </b>
          </div>
          {!feedback?.readOnly && (
            <button className="button button-primary">Save evaluation</button>
          )}
        </form>
      </Modal>
      <Modal
        show={Boolean(reschedule)}
        onHide={() => setReschedule(null)}
        centered
        dialogClassName="hiresphere-modal"
      >
        <form className="feedback-modal reschedule-form" onSubmit={saveReschedule}>
          <div className="section-heading">
            <div>
              <span className="eyebrow">UPDATE INTERVIEW</span>
              <h3>Reschedule conversation</h3>
            </div>
            <button type="button" className="icon-button" onClick={() => setReschedule(null)}>
              <X size={17} />
            </button>
          </div>
          <label className="form-field">
            New date
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              required
              value={reschedule?.date || ''}
              onChange={(e) => setReschedule({ ...reschedule, date: e.target.value })}
            />
          </label>
          <label className="form-field reschedule-time">
            New time
            <input
              type="time"
              required
              value={reschedule?.time || ''}
              onChange={(e) => setReschedule({ ...reschedule, time: e.target.value })}
            />
          </label>
          <button className="button button-primary report-submit">Save new time</button>
        </form>
      </Modal>
    </div>
  );
}
export default InterviewsPage;
