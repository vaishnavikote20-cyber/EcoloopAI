import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail, Lock, Eye, EyeOff, LogIn, UserPlus,
  BookOpen, Users, ShieldCheck, KeyRound, ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usersAPI } from '../services/api';
import CollegeLogo from '../components/CollegeLogo';
import './Auth.css';

const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Science & Engineering',
  'Electronics & Communication',
  'Artificial Intelligence & ML',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical & Electronics',
  'Other',
];

const SEMESTERS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
];

export default function Auth({ defaultTab = 'login' }) {
  const [tab, setTab] = useState(defaultTab);

  /* ── Student Login state ── */
  const [loginEmail, setLoginEmail]       = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd]   = useState(false);
  const [loginLoading, setLoginLoading]   = useState(false);
  const [loginError, setLoginError]       = useState('');
  const [resetMsg, setResetMsg]           = useState('');

  /* ── Student Sign Up state ── */
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    usn: '',
    phone: '',
    password: '',
    department: DEPARTMENTS[0],
    semester: '3rd Semester',
  });
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError]     = useState('');

  /* ── Admin Portal state ── */
  const [hasAdmin, setHasAdmin]               = useState(true);
  const [adminStatusLoading, setAdminStatusLoading] = useState(false);
  const [adminEmail, setAdminEmail]           = useState('');
  const [adminPassword, setAdminPassword]     = useState('');
  const [adminConfirm, setAdminConfirm]       = useState('');
  const [showAdminPwd, setShowAdminPwd]       = useState(false);
  const [adminLoading, setAdminLoading]       = useState(false);
  const [adminError, setAdminError]           = useState('');

  const { login, register, claimAdmin, resetPassword } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (tab !== 'admin') return;
    let cancelled = false;
    setAdminStatusLoading(true);
    usersAPI.getAdminStatus()
      .then((res) => {
        if (!cancelled) setHasAdmin(Boolean(res.data?.data?.hasAdmin));
      })
      .catch(() => {
        if (!cancelled) setHasAdmin(true);
      })
      .finally(() => {
        if (!cancelled) setAdminStatusLoading(false);
      });
    return () => { cancelled = true; };
  }, [tab]);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setResetMsg('');
    if (!loginEmail || !loginPassword) { setLoginError('Please fill in all fields.'); return; }
    setLoginLoading(true);
    try {
      const res = await login(loginEmail, loginPassword);
      navigate(res?.user?.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setLoginError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleForgotPassword = async (emailVal, setErr) => {
    setErr('');
    setResetMsg('');
    if (!emailVal.trim()) {
      setErr('Enter your email address above first, then click Forgot password.');
      return;
    }
    try {
      await resetPassword(emailVal);
      setResetMsg('Password reset link sent! Please check your inbox (and spam folder).');
    } catch (err) {
      setErr(err.message || 'Could not send reset email.');
    }
  };

  const validateRegister = () => {
    if (!form.firstName.trim())       return 'Please enter your first name.';
    if (!form.lastName.trim())        return 'Please enter your last name.';
    if (!form.email.includes('@'))    return 'Please enter a valid college email address.';
    if (!form.usn.trim())             return 'Please enter your University Seat Number (USN).';
    if (form.phone.trim().length < 8) return 'Please enter a valid phone number.';
    if (form.password.length < 6)     return 'Password must be at least 6 characters.';
    return null;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegError('');
    const err = validateRegister();
    if (err) { setRegError(err); return; }
    setRegLoading(true);
    try {
      await register({
        name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        usn: form.usn.trim().toUpperCase(),
        phone: form.phone.trim(),
        password: form.password,
        department: form.department,
        semester: form.semester,
      });
      navigate('/dashboard');
    } catch (err) {
      setRegError(err.message || 'Registration failed. Please try again.');
    } finally {
      setRegLoading(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setAdminError('');
    setResetMsg('');

    if (!adminEmail.includes('@')) {
      setAdminError('Please enter a valid administrator email.');
      return;
    }

    if (!hasAdmin) {
      if (adminPassword.length < 8) {
        setAdminError('Admin password must be at least 8 characters.');
        return;
      }
      if (adminPassword !== adminConfirm) {
        setAdminError('Admin passwords do not match.');
        return;
      }
      setAdminLoading(true);
      try {
        await claimAdmin({ email: adminEmail.trim(), password: adminPassword });
        setHasAdmin(true);
        navigate('/admin');
      } catch (err) {
        setAdminError(err.message || 'Could not claim administrator access.');
      } finally {
        setAdminLoading(false);
      }
      return;
    }

    if (!adminPassword) {
      setAdminError('Please enter your administrator password.');
      return;
    }
    setAdminLoading(true);
    try {
      const res = await login(adminEmail.trim(), adminPassword);
      if (res?.user?.role !== 'admin') {
        setAdminError('This account does not have administrator privileges.');
        return;
      }
      navigate('/admin');
    } catch (err) {
      setAdminError(err.message || 'Administrator sign in failed.');
    } finally {
      setAdminLoading(false);
    }
  };

  const strength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 6)           s++;
    if (p.length >= 10)          s++;
    if (/[A-Z]/.test(p))         s++;
    if (/[0-9]/.test(p))         s++;
    if (/[^A-Za-z0-9]/.test(p))  s++;
    return s;
  })();
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][strength] || '';
  const strengthColor = ['', '#ef4444', '#f59e0b', '#3b82f6', '#22c55e', '#16a34a'][strength] || '';

  const leftContent = {
    login: {
      title: 'Welcome Back!',
      desc: 'Log in to access your listings, connect with fellow students, and manage your Ecoloop AI account.',
      features: [
        { icon: <BookOpen size={15} />, text: 'Browse verified student listings' },
        { icon: <Users size={15} />,    text: 'Connect with students on campus' },
        { icon: <ShieldCheck size={15} />, text: 'Secure college-only marketplace' },
      ],
    },
    register: {
      title: 'Join the Campus Reuse Circle',
      desc: 'Register with your college USN, department, and email to buy, sell, donate, or exchange on campus.',
      features: [
        { icon: <BookOpen size={15} />, text: 'List unused textbooks & gear in minutes' },
        { icon: <Users size={15} />,    text: 'GNDEC Bidar student community' },
        { icon: <ShieldCheck size={15} />, text: 'Verified Firebase Authentication' },
      ],
    },
    admin: {
      title: 'Administrator Portal',
      desc: 'Manage student accounts, monitor marketplace listings, review purchases, and oversee safety reports.',
      features: [
        { icon: <ShieldCheck size={15} />, text: 'Backend-enforced admin access' },
        { icon: <Users size={15} />,       text: 'Student & account status oversight' },
        { icon: <KeyRound size={15} />,    text: 'Protected one-time initial claim' },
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
            Ecoloop AI • GNDEC Bidar
          </div>
          <h2>{leftContent.title}</h2>
          <p>{leftContent.desc}</p>
          <div className="auth-left-features">
            {leftContent.features.map((f) => (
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
        <div className="auth-form-box animate-fade-up" style={{ maxWidth: tab === 'register' ? '560px' : '460px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
              <CollegeLogo size={32} />
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '0.95rem', color: 'var(--clr-primary-dark)' }}>
                Ecoloop AI
              </span>
            </Link>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--clr-text-muted)' }}>
              <ArrowLeft size={14} /> Home
            </Link>
          </div>

          {/* 3-Tab Switcher */}
          <div style={{
            display: 'flex',
            background: 'var(--clr-surface-2)',
            borderRadius: '999px',
            padding: '4px',
            marginBottom: '22px',
            gap: '4px',
            border: '1px solid var(--clr-border)',
          }}>
            {[
              { key: 'login',    label: 'Student Login'   },
              { key: 'register', label: 'Student Sign Up' },
              { key: 'admin',    label: 'Admin Portal'    },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => { setTab(t.key); setLoginError(''); setRegError(''); setAdminError(''); setResetMsg(''); }}
                style={{
                  flex: 1,
                  padding: '9px 6px',
                  border: 'none',
                  borderRadius: '999px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  background: tab === t.key
                    ? 'linear-gradient(135deg, #e5c687, #d4af6a)'
                    : 'transparent',
                  color: tab === t.key ? '#0b0f19' : 'var(--clr-text-muted)',
                  fontFamily: 'inherit',
                  whiteSpace: 'nowrap',
                }}
                id={`tab-${t.key}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* ══ STUDENT LOGIN FORM ══ */}
          {tab === 'login' && (
            <>
              <h1 style={{ marginBottom: '4px' }}>Student Login</h1>
              <p className="subtitle">Enter your college email and password to continue.</p>

              {loginError && <div className="error-msg" style={{ marginTop: '12px' }}><span>⚠️</span> {loginError}</div>}
              {resetMsg && (
                <div style={{ marginTop: '12px', padding: '10px 12px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', fontSize: '0.84rem' }}>
                  ✅ {resetMsg}
                </div>
              )}

              <form className="auth-form" onSubmit={handleLogin} id="login-form" style={{ marginTop: '16px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="login-email">College Email</label>
                  <div className="input-with-icon">
                    <span className="input-icon"><Mail size={16} /></span>
                    <input id="login-email" type="email" className="form-input"
                      placeholder="yourname@college.edu" value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)} autoComplete="email" required />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="login-password">Password</label>
                  <div className="input-with-icon">
                    <span className="input-icon"><Lock size={16} /></span>
                    <input id="login-password" type={showLoginPwd ? 'text' : 'password'} className="form-input"
                      placeholder="Enter your password" value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)} autoComplete="current-password" required />
                    <button type="button" className="password-toggle" onClick={() => setShowLoginPwd(!showLoginPwd)}>
                      {showLoginPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <div style={{ textAlign: 'right', marginTop: '6px' }}>
                    <button
                      type="button"
                      onClick={() => handleForgotPassword(loginEmail, setLoginError)}
                      style={{ background: 'none', border: 'none', color: 'var(--clr-primary)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-lg"
                  style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }}
                  disabled={loginLoading}>
                  {loginLoading ? 'Signing in…' : <><LogIn size={18} /> Sign In as Student</>}
                </button>
              </form>

              <p className="auth-footer-link" style={{ marginTop: '20px' }}>
                New here?{' '}
                <button type="button" onClick={() => setTab('register')} style={{ background: 'none', border: 'none', color: 'var(--clr-primary)', fontWeight: 700, cursor: 'pointer', padding: 0, fontSize: 'inherit', fontFamily: 'inherit' }}>
                  Join the Campus Reuse Circle →
                </button>
              </p>
            </>
          )}

          {/* ══ STUDENT SIGN UP FORM (Detailed 2-column layout) ══ */}
          {tab === 'register' && (
            <>
              <h1 style={{ marginBottom: '4px', fontSize: '1.65rem' }}>Join the Campus Reuse Circle</h1>
              <p className="subtitle">Register with your college USN and email to buy, sell, or donate on campus.</p>

              {regError && <div className="error-msg" style={{ marginTop: '12px' }}><span>⚠️</span> {regError}</div>}

              <form className="auth-form" onSubmit={handleRegister} id="register-form" style={{ marginTop: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-firstName">First Name</label>
                    <input id="reg-firstName" type="text" className="form-input"
                      placeholder="e.g. Kavya" value={form.firstName} onChange={update('firstName')} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-lastName">Last Name</label>
                    <input id="reg-lastName" type="text" className="form-input"
                      placeholder="e.g. Sharma" value={form.lastName} onChange={update('lastName')} required />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-email">College Email</label>
                    <input id="reg-email" type="email" className="form-input"
                      placeholder="name@college.edu" value={form.email} onChange={update('email')} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-usn">University Seat Number (USN)</label>
                    <input id="reg-usn" type="text" className="form-input"
                      placeholder="e.g. 3GN24CS171" value={form.usn}
                      onChange={(e) => setForm((p) => ({ ...p, usn: e.target.value.toUpperCase() }))} required />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-phone">Phone Number</label>
                    <input id="reg-phone" type="tel" className="form-input"
                      placeholder="9845012345" value={form.phone} onChange={update('phone')} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-password">Password (min 6 characters)</label>
                    <div className="input-with-icon">
                      <span className="input-icon"><Lock size={15} /></span>
                      <input id="reg-password" type={showRegPwd ? 'text' : 'password'} className="form-input"
                        placeholder="Create a secure password" value={form.password}
                        onChange={update('password')} autoComplete="new-password" required />
                      <button type="button" className="password-toggle" onClick={() => setShowRegPwd(!showRegPwd)}>
                        {showRegPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                </div>

                {form.password && (
                  <div style={{ marginTop: '-4px' }}>
                    <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} style={{ flex: 1, height: 4, borderRadius: 4, background: i <= strength ? strengthColor : '#334155', transition: 'background 0.2s' }} />
                      ))}
                    </div>
                    <span style={{ fontSize: '0.74rem', color: strengthColor, fontWeight: 600 }}>{strengthLabel}</span>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-department">Department</label>
                    <select id="reg-department" className="form-select" value={form.department} onChange={update('department')}>
                      {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-semester">Current Semester</label>
                    <select id="reg-semester" className="form-select" value={form.semester} onChange={update('semester')}>
                      {SEMESTERS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-lg"
                  style={{ width: '100%', justifyContent: 'center', marginTop: '4px' }}
                  disabled={regLoading} id="register-submit-btn">
                  {regLoading ? 'Creating account…' : <><UserPlus size={18} /> Join Ecoloop AI as Student</>}
                </button>
              </form>

              <p className="auth-footer-link" style={{ marginTop: '16px' }}>
                Already have an account?{' '}
                <button type="button" onClick={() => setTab('login')} style={{ background: 'none', border: 'none', color: 'var(--clr-primary)', fontWeight: 700, cursor: 'pointer', padding: 0, fontSize: 'inherit', fontFamily: 'inherit' }}>
                  Student Login →
                </button>
              </p>
            </>
          )}

          {/* ══ ADMIN PORTAL (One-Time Claim or Admin Sign In) ══ */}
          {tab === 'admin' && (
            <>
              {adminStatusLoading ? (
                <p style={{ color: 'var(--clr-text-muted)', padding: '24px 0', textAlign: 'center' }}>
                  Checking administrator setup status…
                </p>
              ) : (
                <>
                  {!hasAdmin ? (
                    <div style={{
                      border: '1px solid rgba(229, 198, 135, 0.45)',
                      background: 'rgba(229, 198, 135, 0.08)',
                      borderRadius: '14px',
                      padding: '14px 16px',
                      marginBottom: '18px',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.9rem', color: 'var(--clr-primary)', marginBottom: '6px' }}>
                        <KeyRound size={16} /> Initial Administrator Setup (One-Time Claim)
                      </div>
                      <p style={{ fontSize: '0.82rem', color: 'var(--clr-text-muted)', lineHeight: 1.5, margin: 0 }}>
                        No administrator account is registered yet. Choose an administrator email and password below to claim the Ecoloop AI Admin Console. Once claimed, this setup form locks automatically.
                      </p>
                    </div>
                  ) : (
                    <>
                      <h1 style={{ marginBottom: '4px' }}>Admin Portal</h1>
                      <p className="subtitle">Sign in with your authorized administrator credentials.</p>
                    </>
                  )}

                  {adminError && <div className="error-msg" style={{ marginTop: '12px' }}><span>⚠️</span> {adminError}</div>}
                  {resetMsg && (
                    <div style={{ marginTop: '12px', padding: '10px 12px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', fontSize: '0.84rem' }}>
                      ✅ {resetMsg}
                    </div>
                  )}

                  <form className="auth-form" onSubmit={handleAdminSubmit} style={{ marginTop: '14px' }}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="admin-email">Administrator Email</label>
                      <div className="input-with-icon">
                        <span className="input-icon"><Mail size={16} /></span>
                        <input id="admin-email" type="email" className="form-input"
                          placeholder="admin@ecoloop.edu" value={adminEmail}
                          onChange={(e) => setAdminEmail(e.target.value)} autoComplete="email" required />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="admin-password">
                        {hasAdmin ? 'Administrator Password' : 'Create Admin Password (min 8 characters)'}
                      </label>
                      <div className="input-with-icon">
                        <span className="input-icon"><Lock size={16} /></span>
                        <input id="admin-password" type={showAdminPwd ? 'text' : 'password'} className="form-input"
                          placeholder={hasAdmin ? 'Enter admin password' : 'Choose a strong admin password'}
                          value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} required />
                        <button type="button" className="password-toggle" onClick={() => setShowAdminPwd(!showAdminPwd)}>
                          {showAdminPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {hasAdmin && (
                        <div style={{ textAlign: 'right', marginTop: '6px' }}>
                          <button
                            type="button"
                            onClick={() => handleForgotPassword(adminEmail, setAdminError)}
                            style={{ background: 'none', border: 'none', color: 'var(--clr-primary)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}
                          >
                            Forgot password?
                          </button>
                        </div>
                      )}
                    </div>

                    {!hasAdmin && (
                      <div className="form-group">
                        <label className="form-label" htmlFor="admin-confirm">Confirm Admin Password</label>
                        <div className="input-with-icon">
                          <span className="input-icon"><Lock size={16} /></span>
                          <input id="admin-confirm" type="password" className="form-input"
                            placeholder="Repeat admin password" value={adminConfirm}
                            onChange={(e) => setAdminConfirm(e.target.value)} required />
                        </div>
                      </div>
                    )}

                    <button type="submit" className="btn btn-primary btn-lg"
                      style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }}
                      disabled={adminLoading}>
                      {adminLoading
                        ? 'Processing…'
                        : hasAdmin
                        ? <><ShieldCheck size={18} /> Sign In to Admin Console</>
                        : <><KeyRound size={18} /> Claim Admin Access & Sign In</>
                      }
                    </button>
                  </form>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
