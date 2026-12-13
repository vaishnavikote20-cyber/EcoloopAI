import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff, UserPlus, CheckCircle, BookOpen, Users, ShieldCheck, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CollegeLogo from '../components/CollegeLogo';
import './Auth.css';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [showPwd, setShowPwd]       = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');

  const { register } = useAuth();
  const navigate = useNavigate();

  const update = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const validate = () => {
    if (!form.name.trim())          return 'Please enter your full name.';
    if (!form.email.trim())         return 'Please enter your college email.';
    if (!form.email.includes('@'))  return 'Please enter a valid email address.';
    if (form.password.length < 6)   return 'Password must be at least 6 characters.';
    if (form.password !== form.confirm) return 'Passwords do not match.';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const err = validate();
    if (err) { setError(err); return; }
    setLoading(true);

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const strength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 6)  s++;
    if (p.length >= 10) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][strength] || '';
  const strengthColor = ['', '#ef4444', '#f59e0b', '#3b82f6', '#22c55e', '#16a34a'][strength] || '';

  return (
    <div className="auth-wrapper">
      {/* Left panel */}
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
          <h2>Join Campus Reuse Hub</h2>
          <p>Register with your college email and start buying, selling and donating items with your fellow students.</p>

          <div className="auth-left-features">
            {[
              { icon: <BookOpen size={15}  />, text: 'List your unused items in minutes' },
              { icon: <Users size={15}     />, text: 'Verified college student community' },
              { icon: <ShieldCheck size={15}/>,text: 'Safe, campus-only transactions'    },
            ].map(f => (
              <div className="auth-feature" key={f.text}>
                <div className="auth-feature-dot">{f.icon}</div>
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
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
          <h1>Create Account</h1>
          <p className="subtitle">Join your campus marketplace today — it's completely free.</p>

          {error && <div className="error-msg"><span>⚠️</span> {error}</div>}

          <form className="auth-form" onSubmit={handleSubmit} id="register-form">
            {/* Name */}
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <div className="input-with-icon">
                <span className="input-icon"><User size={16} /></span>
                <input
                  id="reg-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Rohan Mehta"
                  value={form.name}
                  onChange={update('name')}
                  autoComplete="name"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">College Email</label>
              <div className="input-with-icon">
                <span className="input-icon"><Mail size={16} /></span>
                <input
                  id="reg-email"
                  type="email"
                  className="form-input"
                  placeholder="yourname@college.edu"
                  value={form.email}
                  onChange={update('email')}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">Password</label>
              <div className="input-with-icon">
                <span className="input-icon"><Lock size={16} /></span>
                <input
                  id="reg-password"
                  type={showPwd ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={update('password')}
                  autoComplete="new-password"
                  required
                />
                <button type="button" className="password-toggle" onClick={() => setShowPwd(!showPwd)} id="reg-pwd-toggle">
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {/* Strength bar */}
              {form.password && (
                <div style={{ marginTop: '6px' }}>
                  <div style={{ display:'flex', gap:'4px', marginBottom:'4px' }}>
                    {[1,2,3,4,5].map(i => (
                      <div key={i} style={{
                        flex: 1, height: 4, borderRadius: 4,
                        background: i <= strength ? strengthColor : '#e5e7eb',
                        transition: 'background 0.2s'
                      }} />
                    ))}
                  </div>
                  <span style={{ fontSize:'0.75rem', color: strengthColor, fontWeight:600 }}>{strengthLabel}</span>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
              <div className="input-with-icon">
                <span className="input-icon"><Lock size={16} /></span>
                <input
                  id="reg-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Re-enter your password"
                  value={form.confirm}
                  onChange={update('confirm')}
                  autoComplete="new-password"
                  required
                />
                <button type="button" className="password-toggle" onClick={() => setShowConfirm(!showConfirm)} id="reg-confirm-toggle">
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.confirm && form.password !== form.confirm && (
                <span style={{ fontSize:'0.75rem', color:'#ef4444', marginTop:'4px' }}>Passwords do not match</span>
              )}
              {form.confirm && form.password === form.confirm && form.confirm.length > 0 && (
                <span style={{ fontSize:'0.75rem', color:'#22c55e', marginTop:'4px', display:'flex', alignItems:'center', gap:4 }}>
                  <CheckCircle size={13} /> Passwords match
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={loading}
              id="register-submit-btn"
            >
              {loading ? (
                <span style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                  <span style={{ width:18,height:18,border:'2px solid rgba(255,255,255,.4)',borderTopColor:'#fff',borderRadius:'50%',animation:'spin 0.8s linear infinite' }} />
                  Creating account…
                </span>
              ) : (
                <><UserPlus size={18} /> Create Account</>
              )}
            </button>
          </form>

          <p className="auth-footer-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
