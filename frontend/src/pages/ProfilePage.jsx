import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { updateUser } from '../redux/slices/authSlice';
import {
  ArrowUpRight,
  Camera,
  Check,
  Download,
  FileText,
  Github,
  Linkedin,
  Save,
  Sparkles,
  Upload
} from 'lucide-react';
import '../styles/Profile.css';
import { API_BASE_URL as api, assetUrl } from '../config/api';

function ProfilePage() {
  const user = useSelector((state) => state.auth.user);
  const token = useSelector((state) => state.auth.token);
  const dispatch = useDispatch();
  const [profile, setProfile] = useState({
    phone: '',
    location: '',
    headline: '',
    summary: '',
    skills: [],
    education: [],
    experience: [],
    certifications: [],
    projects: [],
    achievements: [],
    linkedin: '',
    github: '',
    resume: ''
  });
  const [name, setName] = useState(user?.name || '');
  const [completion, setCompletion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [skillsText, setSkillsText] = useState('');
  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${api}/api/users/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        if (data.profile) {
          setProfile({ ...profile, ...data.profile });
          setSkillsText((data.profile.skills || []).join(', '));
        }
        setName(data.user?.name || '');
        setCompletion(data.completion || 0);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);
  function change(event) {
    setProfile({ ...profile, [event.target.name]: event.target.value });
  }
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch(`${api}/api/users/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...profile,
          name,
          skills: skillsText
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean)
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setMessage('Your profile has been saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }
  async function upload(event, field) {
    const file = event.target.files[0];
    if (!file) return;
    const body = new FormData();
    body.append(field, file);
    try {
      const response = await fetch(`${api}/api/users/${field === 'avatar' ? 'avatar' : 'resume'}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      if (field === 'resume') setProfile({ ...profile, resume: data.resume });
      else {
        localStorage.setItem('hiresphere_user', JSON.stringify(data.user));
        dispatch(updateUser(data.user));
      }
      setMessage(field === 'resume' ? 'Resume uploaded successfully.' : 'Profile picture updated.');
    } catch (err) {
      setError(err.message);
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
    } catch (err) {
      openedWindow?.close();
      setError(err.message);
    }
  }
  return (
    <div className="profile-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">YOUR PROFESSIONAL STORY</span>
          <h1>
            My profile<span className="welcome-dot">.</span>
          </h1>
          <p>A thoughtful profile helps the right teams see what you bring.</p>
        </div>
        <button className="button button-primary" onClick={save} disabled={saving}>
          <Save size={16} />
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>
      {error && <div className="form-alert error-alert">{error}</div>}
      {message && (
        <div className="form-alert success-alert">
          <Check size={16} />
          {message}
        </div>
      )}
      <div className="profile-layout">
        <aside className="profile-sidebar-card">
          <div className="profile-cover"></div>
          <div className="profile-avatar-wrap">
            <div className="profile-avatar">
              {user?.avatar ? (
                <img src={assetUrl(user.avatar)} alt="Profile" />
              ) : (
                name.slice(0, 1).toUpperCase()
              )}
            </div>
            <label className="camera-button" aria-label="Upload profile image">
              <Camera size={15} />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => upload(e, 'avatar')}
              />
            </label>
          </div>
          <div className="profile-summary">
            <h3>{name || user?.name}</h3>
            <p>{profile.headline || 'Add a professional headline'}</p>
            <span className="profile-location">{profile.location || 'Add your location'}</span>
          </div>
          <div className="completion-box">
            <div className="completion-title">
              <span>Profile strength</span>
              <b>{loading ? '—' : `${completion}%`}</b>
            </div>
            <div className="progress-track">
              <span style={{ width: `${completion}%` }} />
            </div>
            <p>
              <Sparkles size={14} /> A complete profile helps you stand out.
            </p>
          </div>
          <div className="profile-sidebar-links">
            {profile.linkedin && (
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                <Linkedin size={16} />
                LinkedIn <ArrowUpRight size={14} />
              </a>
            )}
            {profile.github && (
              <a href={profile.github} target="_blank" rel="noreferrer">
                <Github size={16} />
                GitHub <ArrowUpRight size={14} />
              </a>
            )}
          </div>
        </aside>
        <form className="profile-form" onSubmit={save}>
          <section className="form-card profile-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">BASIC INFORMATION</span>
                <h3>Let people know you</h3>
              </div>
              <span className="section-count">01</span>
            </div>
            <div className="form-grid">
              <label className="form-field">
                Full name
                <input value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
              <label className="form-field">
                Email address
                <input value={user?.email || ''} disabled />
              </label>
              <label className="form-field">
                Phone
                <input
                  name="phone"
                  value={profile.phone || ''}
                  onChange={change}
                  placeholder="+1 555 0100"
                />
              </label>
              <label className="form-field">
                Location
                <input
                  name="location"
                  value={profile.location || ''}
                  onChange={change}
                  placeholder="City, Country"
                />
              </label>
              <label className="form-field full-span">
                Professional headline
                <input
                  name="headline"
                  value={profile.headline || ''}
                  onChange={change}
                  placeholder="e.g. Frontend developer focused on accessible products"
                />
              </label>
              <label className="form-field full-span">
                About you
                <textarea
                  name="summary"
                  value={profile.summary || ''}
                  onChange={change}
                  rows="4"
                  placeholder="Share a little about your experience, strengths, and the work you enjoy."
                />
              </label>
            </div>
          </section>
          <section className="form-card profile-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">YOUR EXPERIENCE</span>
                <h3>Skills and background</h3>
              </div>
              <span className="section-count">02</span>
            </div>
            <div className="form-grid">
              <label className="form-field full-span">
                Skills <small>Separate skills with commas</small>
                <input
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="React, Research, Project management"
                />
              </label>
              <label className="form-field full-span">
                Education <small>One item per line: School, degree, field, graduation year</small>
                <textarea
                  rows="3"
                  value={(profile.education || [])
                    .map(
                      (item) =>
                        `${item.school || ''}, ${item.degree || ''}, ${item.field || ''}, ${item.endYear || ''}`
                    )
                    .join('\n')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      education: e.target.value
                        .split('\n')
                        .filter(Boolean)
                        .map((line) => {
                          const [school, degree, field, endYear] = line
                            .split(',')
                            .map((v) => v.trim());
                          return { school, degree, field, endYear: Number(endYear) || undefined };
                        })
                    })
                  }
                  placeholder="University, BSc, Computer Science, 2024"
                />
              </label>
              <label className="form-field full-span">
                Work experience <small>One item per line: Role, company, short description</small>
                <textarea
                  rows="3"
                  value={(profile.experience || [])
                    .map(
                      (item) =>
                        `${item.title || ''}, ${item.company || ''}, ${item.description || ''}`
                    )
                    .join('\n')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      experience: e.target.value
                        .split('\n')
                        .filter(Boolean)
                        .map((line) => {
                          const [title, company, ...description] = line
                            .split(',')
                            .map((v) => v.trim());
                          return { title, company, description: description.join(', ') };
                        })
                    })
                  }
                  placeholder="Product designer, Acme, Led a redesign of onboarding"
                />
              </label>
              <label className="form-field full-span">
                Certifications <small>Separate certifications with commas</small>
                <input
                  value={(profile.certifications || []).map((x) => x.name || x).join(', ')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      certifications: e.target.value
                        .split(',')
                        .map((name) => ({ name: name.trim() }))
                        .filter((item) => item.name)
                    })
                  }
                />
              </label>
              <label className="form-field full-span">
                Projects <small>One item per line: Project name, description, link</small>
                <textarea
                  rows="3"
                  value={(profile.projects || [])
                    .map(
                      (item) => `${item.name || ''}, ${item.description || ''}, ${item.link || ''}`
                    )
                    .join('\n')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      projects: e.target.value
                        .split('\n')
                        .filter(Boolean)
                        .map((line) => {
                          const [projectName, description, link] = line
                            .split(',')
                            .map((v) => v.trim());
                          return { name: projectName, description, link };
                        })
                    })
                  }
                />
              </label>
              <label className="form-field full-span">
                Achievements <small>Separate achievements with commas</small>
                <input
                  value={(profile.achievements || []).join(', ')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      achievements: e.target.value
                        .split(',')
                        .map((x) => x.trim())
                        .filter(Boolean)
                    })
                  }
                />
              </label>
            </div>
          </section>
          <section className="form-card profile-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">LINKS AND DOCUMENTS</span>
                <h3>Make it easy to connect</h3>
              </div>
              <span className="section-count">03</span>
            </div>
            <div className="form-grid">
              <label className="form-field">
                LinkedIn profile
                <input
                  name="linkedin"
                  type="url"
                  value={profile.linkedin || ''}
                  onChange={change}
                  placeholder="https://linkedin.com/in/…"
                />
              </label>
              <label className="form-field">
                GitHub profile
                <input
                  name="github"
                  type="url"
                  value={profile.github || ''}
                  onChange={change}
                  placeholder="https://github.com/…"
                />
              </label>
              <label className="form-field full-span">
                Resume <small>PDF file, up to 5 MB</small>
                <div className="resume-upload">
                  <div className="resume-file">
                    <FileText size={20} />
                    <span>
                      <b>{profile.resume ? profile.resume.split('/').pop() : 'Add your resume'}</b>
                      <small>
                        {profile.resume ? 'Resume available to recruiters' : 'PDF only · Max 5 MB'}
                      </small>
                    </span>
                  </div>
                  <label className="button button-secondary">
                    <Upload size={15} /> {profile.resume ? 'Replace' : 'Upload'}
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => upload(e, 'resume')}
                    />
                  </label>
                  {profile.resume && (
                    <a
                      className="icon-button"
                      href={assetUrl(profile.resume)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="View resume"
                      onClick={(event) => openResume(event, profile.resume)}
                    >
                      <Download size={16} />
                    </a>
                  )}
                </div>
              </label>
            </div>
          </section>
          <button className="button button-primary profile-submit" disabled={saving}>
            <Save size={16} />
            {saving ? 'Saving changes…' : 'Save changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
export default ProfilePage;
