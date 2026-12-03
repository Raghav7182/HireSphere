import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound
} from 'lucide-react';
import { setAuth } from '../redux/slices/authSlice';
import { API_BASE_URL as api } from '../config/api';
import '../styles/Auth.css';

function AuthPage({ mode }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'candidate' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';
  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (mode === 'register' && form.password.length < 8)
      return setError('Use a password with at least 8 characters.');
    setLoading(true);
    try {
      const resetToken = window.location.pathname.split('/').pop();
      const endpoint = isForgot
        ? '/api/auth/forgot-password'
        : isReset
          ? `/api/auth/reset-password/${resetToken}`
          : `/api/auth/${isRegister ? 'register' : 'login'}`;
      const response = await fetch(`${api}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Something went wrong.');
      if (isForgot) {
        setMessage(data.message);
        setDevToken(data.resetToken || '');
      } else if (isReset) {
        setMessage(data.message);
        setForm({ ...form, password: '' });
      } else {
        localStorage.setItem('hiresphere_user', JSON.stringify(data.user));
        localStorage.setItem('hiresphere_token', data.token);
        dispatch(setAuth({ user: data.user, token: data.token }));
        window.location.assign(`/${data.user.role}`);
      }
    } catch (err) {
      setError(err.message || 'Could not connect to HireSphere. Check that the API is running.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-story">
        <Link to="/jobs" className="brand auth-brand">
          <span className="brand-mark">
            <BriefcaseBusiness size={20} />
          </span>
          <span>
            hire<span>sphere</span>
          </span>
        </Link>
        <div className="story-content">
          <span className="eyebrow light">YOUR NEXT CHAPTER STARTS HERE</span>
          <h1>
            Good work
            <br />
            finds its people.
          </h1>
          <p>One place to discover opportunities, build your team, and move careers forward.</p>
          <div className="story-metric">
            <div className="metric-avatars">
              <span>J</span>
              <span>M</span>
              <span>A</span>
              <span>+</span>
            </div>
            <span>Built for the people behind every great hire</span>
          </div>
        </div>
        <div className="story-footer">A calmer way to find the right fit.</div>
      </section>
      <section className="auth-panel">
        <div className="auth-box">
          <Link className="auth-back" to="/jobs">
            <ArrowLeft size={16} /> Back to job search
          </Link>
          <span className="eyebrow">
            {isForgot ? 'ACCOUNT RECOVERY' : isRegister ? 'GET STARTED' : 'WELCOME BACK'}
          </span>
          <h2>
            {isForgot
              ? 'Reset your password'
              : isRegister
                ? 'Create your account'
                : 'Sign in to HireSphere'}
          </h2>
          <p className="auth-subtitle">
            {isForgot
              ? 'We’ll help you get back into your account.'
              : isRegister
                ? 'Your next opportunity begins with a profile.'
                : 'Pick up where you left off.'}
          </p>
          <form onSubmit={submit} className="auth-form">
            {isRegister && (
              <label>
                Full name
                <div className="input-wrap">
                  <UserRound size={18} />
                  <input
                    name="name"
                    value={form.name}
                    onChange={change}
                    placeholder="Your name"
                    required
                    autoComplete="name"
                  />
                </div>
              </label>
            )}
            <label>
              Email address
              <div className="input-wrap">
                <Mail size={18} />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={change}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                />
              </div>
            </label>
            {!isForgot && (
              <label>
                {isReset ? 'New password' : 'Password'}
                <div className="input-wrap">
                  <LockKeyhole size={18} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={change}
                    placeholder="At least 8 characters"
                    required
                    minLength={8}
                    autoComplete={isRegister || isReset ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    className="input-icon-button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
            )}
            {isRegister && (
              <label>
                I’m joining as
                <select name="role" value={form.role} onChange={change}>
                  <option value="candidate">Candidate — looking for a role</option>
                  <option value="recruiter">Recruiter — hiring talent</option>
                </select>
              </label>
            )}
            {!isRegister && !isForgot && (
              <div className="form-inline">
                <span>Secure sign in</span>
                <Link to="/forgot-password">Forgot password?</Link>
              </div>
            )}
            {error && <div className="form-alert error-alert">{error}</div>}
            {message && (
              <div className="form-alert success-alert">
                {message}
                {devToken && (
                  <div className="reset-token">
                    <span>Development reset token</span>
                    <code>{devToken}</code>
                    <Link to={`/reset-password/${devToken}`}>Set a new password</Link>
                    <small>In production, reset instructions must be delivered by email.</small>
                  </div>
                )}
              </div>
            )}
            <button className="button button-primary auth-submit" disabled={loading}>
              {loading
                ? 'Please wait…'
                : isForgot
                  ? 'Send reset instructions'
                  : isReset
                    ? 'Set new password'
                    : isRegister
                      ? 'Create account'
                      : 'Sign in'}{' '}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>
          {(isForgot || isReset) && message && (
            <p className="auth-switch">
              <Link to="/login">Return to sign in</Link>
            </p>
          )}
          {!isForgot && !isReset && (
            <p className="auth-switch">
              {isRegister ? 'Already have an account?' : 'New to HireSphere?'}{' '}
              <Link to={isRegister ? '/login' : '/register'}>
                {isRegister ? 'Sign in' : 'Create an account'}
              </Link>
            </p>
          )}
        </div>
        <footer className="auth-legal">
          By continuing, you agree to our <a href="#terms">Terms</a> and{' '}
          <a href="#privacy">Privacy Policy</a>.
        </footer>
      </section>
    </div>
  );
}
export default AuthPage;
