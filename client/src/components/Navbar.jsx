import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu, X, LogIn, LogOut, Bell, Heart,
  Mail, Lock, Eye, EyeOff, User, UserPlus, Zap, ChevronDown
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import CollegeLogo from './CollegeLogo';
import './components.css';

/* ── Mini Auth Dropdown ── */
function AuthDropdown({ onClose }) {
  const [tab, setTab]           = useState('login');
  const [loginEmail, setLoginEmail]       = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError]     = useState('');

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [showRegPwd, setShowRegPwd]   = useState(false);
  const [regLoading, setRegLoading]   = useState(false);
  const [regError, setRegError]       = useState('');

  const { login, loginAsDemo, register } = useAuth();
  const navigate = useNavigate();
  const update = (f) => (e) => setForm(p => ({ ...p, [f]: e.target.value }));

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail || !loginPassword) { setLoginError('Fill in all fields.'); return; }
    setLoginLoading(true);
    try {
      await login(loginEmail, loginPassword);
      onClose();
      navigate('/dashboard');
    } catch (err) {
      setLoginError(err.message || 'Login failed.');
    } finally { setLoginLoading(false); }
  };

  const handleDemo = (role) => {
    loginAsDemo(role);
    onClose();
    navigate(role === 'admin' ? '/admin' : '/dashboard');
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegError('');
    if (!form.name.trim())              { setRegError('Enter your name.'); return; }
    if (!form.email.includes('@'))      { setRegError('Enter a valid email.'); return; }
    if (form.password.length < 6)       { setRegError('Password min 6 chars.'); return; }
    if (form.password !== form.confirm) { setRegError("Passwords don't match."); return; }
    setRegLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      onClose();
      navigate('/dashboard');
    } catch (err) {
      setRegError(err.message || 'Registration failed.');
    } finally { setRegLoading(false); }
  };

  const spinner = (
    <span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
  );

  return (
    <div style={{
      position: 'absolute', top: 'calc(100% + 10px)', right: 0,
      width: 340, background: '#fff', borderRadius: 16,
      boxShadow: '0 20px 60px rgba(0,0,0,0.18)', border: '1px solid var(--clr-border)',
      zIndex: 2000, overflow: 'hidden',
    }}>
      {/* Tab switcher */}
      <div style={{ display: 'flex', background: '#f3f4f6', margin: '12px 12px 0', borderRadius: 10, padding: 3, gap: 3 }}>
        {[{ key: 'login', label: 'Sign In' }, { key: 'register', label: 'Register' }].map(t => (
          <button key={t.key} onClick={() => { setTab(t.key); setLoginError(''); setRegError(''); }}
            style={{
              flex: 1, padding: '8px 0', border: 'none', borderRadius: 8,
              fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit',
              transition: 'all 0.2s',
              background: tab === t.key ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : 'transparent',
              color: tab === t.key ? '#0b0f19' : '#64748b',
              boxShadow: tab === t.key ? '0 3px 10px rgba(245, 158, 11, 0.28)' : 'none',
            }}>
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ padding: '16px 16px 20px' }}>

        {/* ── LOGIN ── */}
        {tab === 'login' && (
          <>
            {/* Quick demo */}
            <div style={{ background: '#fefce8', border: '1.5px dashed #f59e0b', borderRadius: 10, padding: '10px 12px', marginBottom: 14 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#92400e', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Zap size={12} /> Quick Demo
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => handleDemo('student')} style={{ flex: 1, padding: '6px 0', borderRadius: 8, border: 'none', background: '#fbbf24', color: '#0b0f19', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  As Student
                </button>
                <button onClick={() => handleDemo('admin')} style={{ flex: 1, padding: '6px 0', borderRadius: 8, border: 'none', background: '#0f172a', color: '#fbbf24', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  As Admin
                </button>
              </div>
            </div>

            {loginError && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 10px', fontSize: '0.8rem', color: '#dc2626', marginBottom: 10 }}>
                ⚠️ {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input type="email" placeholder="College email" value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)} required
                  style={{ width: '100%', padding: '9px 10px 9px 32px', borderRadius: 8, border: '1.5px solid var(--clr-border)', fontSize: '0.88rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input type={showPwd ? 'text' : 'password'} placeholder="Password" value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)} required
                  style={{ width: '100%', padding: '9px 36px 9px 32px', borderRadius: 8, border: '1.5px solid var(--clr-border)', fontSize: '0.88rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                <button type="button" onClick={() => setShowPwd(!showPwd)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', display: 'flex', padding: 0 }}>
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <button type="submit" disabled={loginLoading}
                style={{ width: '100%', padding: '10px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: '#0b0f19', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                {loginLoading ? spinner : <><LogIn size={15} /> Sign In</>}
              </button>
            </form>

            <p style={{ textAlign: 'center', marginTop: 12, fontSize: '0.82rem', color: '#6b7280' }}>
              No account?{' '}
              <button onClick={() => setTab('register')} style={{ background: 'none', border: 'none', color: 'var(--clr-primary)', fontWeight: 700, cursor: 'pointer', padding: 0, fontSize: 'inherit', fontFamily: 'inherit' }}>
                Register free →
              </button>
            </p>
          </>
        )}

        {/* ── REGISTER ── */}
        {tab === 'register' && (
          <>
            {regError && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 10px', fontSize: '0.8rem', color: '#dc2626', marginBottom: 10 }}>
                ⚠️ {regError}
              </div>
            )}
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ position: 'relative' }}>
                <User size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input type="text" placeholder="Full name" value={form.name}
                  onChange={update('name')} required
                  style={{ width: '100%', padding: '9px 10px 9px 32px', borderRadius: 8, border: '1.5px solid var(--clr-border)', fontSize: '0.88rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
              </div>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input type="email" placeholder="College email" value={form.email}
                  onChange={update('email')} required
                  style={{ width: '100%', padding: '9px 10px 9px 32px', borderRadius: 8, border: '1.5px solid var(--clr-border)', fontSize: '0.88rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input type={showRegPwd ? 'text' : 'password'} placeholder="Password (min 6)" value={form.password}
                  onChange={update('password')} required
                  style={{ width: '100%', padding: '9px 36px 9px 32px', borderRadius: 8, border: '1.5px solid var(--clr-border)', fontSize: '0.88rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                <button type="button" onClick={() => setShowRegPwd(!showRegPwd)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', display: 'flex', padding: 0 }}>
                  {showRegPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input type="password" placeholder="Confirm password" value={form.confirm}
                  onChange={update('confirm')} required
                  style={{ width: '100%', padding: '9px 10px 9px 32px', borderRadius: 8, border: '1.5px solid var(--clr-border)', fontSize: '0.88rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
              </div>
              <button type="submit" disabled={regLoading}
                style={{ width: '100%', padding: '10px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #0f295c, #1d4ed8)', color: '#fff', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                {regLoading ? spinner : <><UserPlus size={15} /> Create Account</>}
              </button>
            </form>

            <p style={{ textAlign: 'center', marginTop: 12, fontSize: '0.82rem', color: '#6b7280' }}>
              Have an account?{' '}
              <button onClick={() => setTab('login')} style={{ background: 'none', border: 'none', color: 'var(--clr-primary)', fontWeight: 700, cursor: 'pointer', padding: 0, fontSize: 'inherit', fontFamily: 'inherit' }}>
                Sign in →
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Navbar ── */
export default function Navbar() {
  const [scrolled, setScrolled]     = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authOpen, setAuthOpen]     = useState(false);
  const authRef = useRef(null);

  const { user, logout, isAdmin } = useAuth();
  const { notifications, unreadCount, markAllRead, wishlist } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => { if (window.innerWidth > 768) setMobileOpen(false); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => { if (authRef.current && !authRef.current.contains(e.target)) setAuthOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileOpen(false);
  };

  const navLinks = [
    { to: '/',        label: 'Home'      },
    { to: '/browse',  label: 'Browse'    },
    { to: '/upload',  label: 'Sell / Donate' },
    ...(user ? [
      { to: '/dashboard',   label: 'Dashboard'   },
      { to: '/my-listings', label: 'My Listings' },
    ] : []),
    ...(isAdmin ? [{ to: '/admin', label: 'Admin Panel' }] : []),
  ];

  return (
    <header className={`navbar ${scrolled ? 'navbar-solid' : 'navbar-transparent'}`}>
      <div className="container">
        <nav className="navbar-inner">

          {/* Logo */}
          <Link to="/" className="navbar-logo" onClick={() => setMobileOpen(false)}>
            <CollegeLogo size={40} variant={scrolled ? 'default' : 'light'} />
            <div className="navbar-logo-text">
              <span className="navbar-logo-name">Campus Reuse Hub</span>
              <span className="navbar-logo-tagline">Reuse • Share • Sustain</span>
            </div>
          </Link>

          {/* Desktop Links */}
          <div className="navbar-links">
            {navLinks.map(link => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                {link.label}
              </NavLink>
            ))}
          </div>

          {/* Desktop Actions */}
          <div className="navbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>

            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 10px', background: 'var(--clr-surface-2)', borderRadius: '24px', border: '1px solid var(--clr-border)' }}>
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--clr-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}>
                    {user.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--clr-text)' }}>
                    {user.name?.split(' ')[0]}
                  </span>
                  {isAdmin && (
                    <span style={{ fontSize: '0.65rem', background: '#dc2626', color: '#fff', padding: '2px 6px', borderRadius: '10px', fontWeight: 700 }}>
                      ADMIN
                    </span>
                  )}
                </div>
                <button onClick={handleLogout} className="btn btn-secondary btn-sm" title="Sign Out" style={{ padding: '8px 10px' }}>
                  <LogOut size={14} />
                </button>
              </div>
            ) : (
              /* ── Auth dropdown trigger ── */
              <div ref={authRef} style={{ position: 'relative' }}>
                <button
                  id="navbar-auth-btn"
                  onClick={() => setAuthOpen(!authOpen)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px', borderRadius: 24, border: 'none',
                    background: scrolled
                      ? 'linear-gradient(135deg, #fbbf24, #f59e0b)'
                      : 'rgba(251, 191, 36, 0.18)',
                    backdropFilter: scrolled ? 'none' : 'blur(8px)',
                    outline: scrolled ? 'none' : '1px solid rgba(251, 191, 36, 0.5)',
                    color: scrolled ? '#0b0f19' : '#fbbf24', fontWeight: 700, fontSize: '0.88rem',
                    cursor: 'pointer', fontFamily: 'inherit',
                    boxShadow: scrolled ? '0 4px 14px rgba(245, 158, 11, 0.3)' : 'none',
                    transition: 'all 0.2s',
                  }}
                >
                  <LogIn size={15} />
                  Login / Register
                  <ChevronDown size={14} style={{ transition: 'transform 0.2s', transform: authOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                </button>

                {authOpen && <AuthDropdown onClose={() => setAuthOpen(false)} />}
              </div>
            )}
          </div>

          {/* Mobile Toggle */}
          <button className={`navbar-toggle ${mobileOpen ? 'open' : ''}`}
            onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation" id="navbar-toggle-btn">
            <span /><span /><span />
          </button>
        </nav>
      </div>

      {/* Mobile Menu */}
      <div className={`navbar-mobile ${mobileOpen ? 'open' : ''}`}>
        {navLinks.map(link => (
          <Link key={link.to} to={link.to} className="nav-link-mobile" onClick={() => setMobileOpen(false)}>
            {link.label}
          </Link>
        ))}
        <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
          {user ? (
            <button className="btn btn-secondary btn-sm" onClick={handleLogout} style={{ flex: 1, justifyContent: 'center' }}>
              <LogOut size={15} /> Logout
            </button>
          ) : (
            <button onClick={() => { setMobileOpen(false); navigate('/login'); }}
              style={{ flex: 1, padding: '10px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: '#0b0f19', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
              Login / Register
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
