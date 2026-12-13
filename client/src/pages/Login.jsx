import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail, Lock, Eye, EyeOff, LogIn, UserPlus,
  BookOpen, Users, ShieldCheck, Zap, User, CheckCircle, ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CollegeLogo from '../components/CollegeLogo';
import './Auth.css';

export default function Auth({ defaultTab = 'login' }) {
  const [tab, setTab] = useState(defaultTab);

  /* ── Login state ── */
  const [loginEmail, setLoginEmail]       = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd]   = useState(false);
  const [loginLoading, setLoginLoading]   = useState(false);
  const [loginError, setLoginError]       = useState('');

  /* ── Register state ── */
  const [form, setForm]                   = useState({ name: '', email: '', password: '', confirm: '' });
  const [showRegPwd, setShowRegPwd]       = useState(false);
  const [showConfirm, setShowConfirm]     = useState(false);
  const [regLoading, setRegLoading]       = useState(false);
  const [regError, setRegError]           = useState('');

  const { login, loginAsDemo, register } = useAuth();
  const navigate = useNavigate();

  /* ── Handlers ── */
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail || !loginPassword) { setLoginError('Please fill in all fields.'); return; }
    setLoginLoading(true);
    try {
      await login(loginEmail, loginPassword);
      navigate('/dashboard');
    } catch (err) {
      setLoginError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleQuickDemo = (role) => {
    loginAsDemo(role);
    navigate(role === 'admin' ? '/admin' : '/dashboard');
  };

  const update = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const validate = () => {
    if (!form.name.trim())              return 'Please enter your full name.';
    if (!form.email.trim())             return 'Please enter your college email.';
    if (!form.email.includes('@'))      return 'Please enter a valid email address.';
    if (form.password.length < 6)       return 'Password must be at least 6 characters.';
    if (form.password !== form.confirm) return 'Passwords do not match.';
    return null;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegError('');
    const err = validate();
    if (err) { setRegError(err); return; }
    setRegLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate('/dashboard');
    } catch (err) {
      setRegError(err.message || 'Registration failed. Please try again.');
    } finally {
      setRegLoading(false);
    }
  };

  /* ── Password strength ── */
  const strength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 6)           s++;
    if (p.length >= 10)          s++;
    if (/[A-Z]/.test(p))        s++;
    if (/[0-9]/.test(p))        s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][strength] || '';
  const strengthColor = ['', '#ef4444', '#f59e0b', '#3b82f6', '#22c55e', '#16a34a'][strength] || '';

  /* ── Left panel content by tab ── */
  const leftContent = {
    login: {
      title: 'Welcome Back!',
      desc: 'Log in to access your listings, connect with sellers and manage your account.',
      features: [
        { icon: <BookOpen size={15} />, text: 'Access thousands of student listings' },
        { icon: <Users size={15} />,    text: 'Connect with students on campus'      },
        { icon: <ShieldCheck size={15} />, text: 'Secure college-only marketplace'  },
      ],
    },
    register: {
      title: 'Join Campus Reuse Hub',
      desc: 'Register with your college email and start buying, selling and donating items with your fellow students.',
      features: [
        { icon: <BookOpen size={15} />,    text: 'List your unused items in minutes'   },
        { icon: <Users size={15} />,       text: 'Verified college student community'  },
        { icon: <ShieldCheck size={15} />, text: 'Safe, campus-only transactions'      },
      ],
    },
  }[tab];

  return (
    <div className="auth-wrapper">
      {/* ── Left panel ── */}
      <div className="auth-left">
        <div className="auth-left-content animate-fade-up">
          <div className="auth-left-icon">
            <CollegeLogo size={54} variant="light" />
          </div>
          <div style={{
            display: 'inline-block',
            fontSize: '0.7rem',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: '#bfdbfe',
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            padding: '4px 12px',
            borderRadius: '9999px',
            marginBottom: '14px',
          }}>
            Official Campus Portal
          </div>
          <h2>{leftContent.title}</h2>
          <p>{leftContent.desc}</p>
          <div className="auth-left-features">
            {leftContent.features.map(f => (
              <div className="auth-feature" key={f.text}>
                <div className="auth-feature-dot">{f.icon}</div>
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="auth-right">
        <div className="auth-form-box animate-fade-up">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
              <CollegeLogo size={32} />
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '0.95rem', color: 'var(--clr-primary-dark)' }}>
                Campus Reuse Hub
              </span>
            </Link>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--clr-text-muted)' }}>
              <ArrowLeft size={14} /> Home
            </Link>
          </div>

          {/* Tab switcher */}
          <div style={{
            display: 'flex',
            background: 'var(--clr-surface-2)',
            borderRadius: '12px',
            padding: '4px',
            marginBottom: '24px',
            gap: '4px',
            border: '1px solid var(--clr-border)',
          }}>
            {[
              { key: 'login',    label: 'Sign In'  },
              { key: 'register', label: 'Register' },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => { setTab(t.key); setLoginError(''); setRegError(''); }}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  border: 'none',
                  borderRadius: '9px',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  background: tab === t.key
                    ? 'linear-gradient(135deg, #fbbf24, #f59e0b)'
                    : 'transparent',
                  color: tab === t.key ? '#0b0f19' : 'var(--clr-text-muted)',
                  boxShadow: tab === t.key ? '0 4px 12px rgba(245, 158, 11, 0.28)' : 'none',
                  fontFamily: 'inherit',
                }}
                id={`tab-${t.key}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* ══ LOGIN FORM ══ */}
          {tab === 'login' && (
            <>
              <h1 style={{ marginBottom: '4px' }}>Sign In</h1>
              <p className="subtitle">Enter your college email and password to continue.</p>

              {/* Quick Demo */}
              <div style={{ background: '#fefce8', border: '1.5px dashed #f59e0b', borderRadius: '12px', padding: '12px 14px', marginBottom: '20px', marginTop: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 700, color: '#92400e', marginBottom: '8px' }}>
                  <Zap size={14} /> Quick Demo Access (Presentation Mode)
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" onClick={() => handleQuickDemo('student')} className="btn btn-sm"
                    style={{ flex: 1, background: '#fbbf24', color: '#0b0f19', fontWeight: 700, fontSize: '0.78rem', justifyContent: 'center' }}>
                    Login as Student
                  </button>
                  <button type="button" onClick={() => handleQuickDemo('admin')} className="btn btn-sm"
                    style={{ flex: 1, background: '#0f172a', color: '#fbbf24', fontWeight: 700, fontSize: '0.78rem', justifyContent: 'center' }}>
                    Login as Admin
                  </button>
                </div>
              </div>

              {loginError && <div className="error-msg"><span>⚠️</span> {loginError}</div>}

              <form className="auth-form" onSubmit={handleLogin} id="login-form">
                <div className="form-group">
                  <label className="form-label" htmlFor="login-email">College Email</label>
                  <div className="input-with-icon">
                    <span className="input-icon"><Mail size={16} /></span>
                    <input id="login-email" type="email" className="form-input"
                      placeholder="yourname@college.edu" value={loginEmail}
                      onChange={e => setLoginEmail(e.target.value)} autoComplete="email" required />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="login-password">Password</label>
                  <div className="input-with-icon">
                    <span className="input-icon"><Lock size={16} /></span>
                    <input id="login-password" type={showLoginPwd ? 'text' : 'password'} className="form-input"
                      placeholder="Enter your password" value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)} autoComplete="current-password" required />
                    <button type="button" className="password-toggle" onClick={() => setShowLoginPwd(!showLoginPwd)} id="login-pwd-toggle">
                      {showLoginPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-lg"
                  style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }}
                  disabled={loginLoading} id="login-submit-btn">
                  {loginLoading ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                      Signing in…
                    </span>
                  ) : <><LogIn size={18} /> Sign In</>}
                </button>
              </form>

              <p className="auth-footer-link" style={{ marginTop: '20px' }}>
                Don't have an account?{' '}
                <button onClick={() => setTab('register')} style={{ background: 'none', border: 'none', color: 'var(--clr-primary)', fontWeight: 700, cursor: 'pointer', padding: 0, fontSize: 'inherit', fontFamily: 'inherit' }}>
                  Create one free →
                </button>
              </p>
            </>
          )}

          {/* ══ REGISTER FORM ══ */}
          {tab === 'register' && (
            <>
              <h1 style={{ marginBottom: '4px' }}>Create Account</h1>
              <p className="subtitle">Join your campus marketplace today — it's completely free.</p>

              {regError && <div className="error-msg" style={{ marginTop: '12px' }}><span>⚠️</span> {regError}</div>}

              <form className="auth-form" onSubmit={handleRegister} id="register-form" style={{ marginTop: '16px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-name">Full Name</label>
                  <div className="input-with-icon">
                    <span className="input-icon"><User size={16} /></span>
                    <input id="reg-name" type="text" className="form-input"
                      placeholder="e.g. Rohan Mehta" value={form.name}
                      onChange={update('name')} autoComplete="name" required />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-email">College Email</label>
                  <div className="input-with-icon">
                    <span className="input-icon"><Mail size={16} /></span>
                    <input id="reg-email" type="email" className="form-input"
                      placeholder="yourname@college.edu" value={form.email}
                      onChange={update('email')} autoComplete="email" required />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-password">Password</label>
                  <div className="input-with-icon">
                    <span className="input-icon"><Lock size={16} /></span>
                    <input id="reg-password" type={showRegPwd ? 'text' : 'password'} className="form-input"
                      placeholder="Minimum 6 characters" value={form.password}
                      onChange={update('password')} autoComplete="new-password" required />
                    <button type="button" className="password-toggle" onClick={() => setShowRegPwd(!showRegPwd)} id="reg-pwd-toggle">
                      {showRegPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {form.password && (
                    <div style={{ marginTop: '6px' }}>
                      <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                        {[1,2,3,4,5].map(i => (
                          <div key={i} style={{ flex: 1, height: 4, borderRadius: 4, background: i <= strength ? strengthColor : '#e5e7eb', transition: 'background 0.2s' }} />
                        ))}
                      </div>
                      <span style={{ fontSize: '0.75rem', color: strengthColor, fontWeight: 600 }}>{strengthLabel}</span>
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
                  <div className="input-with-icon">
                    <span className="input-icon"><Lock size={16} /></span>
                    <input id="reg-confirm" type={showConfirm ? 'text' : 'password'} className="form-input"
                      placeholder="Re-enter your password" value={form.confirm}
                      onChange={update('confirm')} autoComplete="new-password" required />
                    <button type="button" className="password-toggle" onClick={() => setShowConfirm(!showConfirm)} id="reg-confirm-toggle">
                      {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {form.confirm && form.password !== form.confirm && (
                    <span style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>Passwords do not match</span>
                  )}
                  {form.confirm && form.password === form.confirm && form.confirm.length > 0 && (
                    <span style={{ fontSize: '0.75rem', color: '#22c55e', marginTop: '4px', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <CheckCircle size={13} /> Passwords match
                    </span>
                  )}
                </div>

                <button type="submit" className="btn btn-primary btn-lg"
                  style={{ width: '100%', justifyContent: 'center' }}
                  disabled={regLoading} id="register-submit-btn">
                  {regLoading ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                      Creating account…
                    </span>
                  ) : <><UserPlus size={18} /> Create Account</>}
                </button>
              </form>

              <p className="auth-footer-link" style={{ marginTop: '20px' }}>
                Already have an account?{' '}
                <button onClick={() => setTab('login')} style={{ background: 'none', border: 'none', color: 'var(--clr-primary)', fontWeight: 700, cursor: 'pointer', padding: 0, fontSize: 'inherit', fontFamily: 'inherit' }}>
                  Sign in →
                </button>
              </p>
            </>
          )}

        </div>
      </div>
    </div>
  );
}
