import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  FaShieldAlt,
  FaUserGraduate,
  FaUserPlus,
  FaMicrochip,
  FaCheckCircle,
  FaArrowLeft,
  FaEye,
  FaEyeSlash,
} from 'react-icons/fa';
import { useLMS } from '../context/LMSContext';

const AuthPage = ({ defaultMode = 'student-login' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    loginAdmin,
    loginStudent,
    signupStudent,
    sendPasswordResetEmail,
    updateUserPassword,
    data,
    currentUser,
  } = useLMS();

  const initialMode =
    new URLSearchParams(location.search).get('mode') || defaultMode;

  const [mode, setMode] = useState(initialMode); // student-login | student-signup | admin-login | forgot-password | reset-password
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Signup fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [background, setBackground] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const queryMode = new URLSearchParams(location.search).get('mode');
    if (queryMode) setMode(queryMode);
  }, [location.search]);

  useEffect(() => {
    setError('');
    setSuccessMsg('');
  }, [mode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      if (mode === 'forgot-password') {
        const res = await sendPasswordResetEmail(email);
        if (res.ok) {
          setSuccessMsg('Password reset instructions have been sent to your email address. Please check your inbox (and spam folder).');
        } else {
          setError(res.error);
        }
        return;
      }

      if (mode === 'reset-password') {
        if (password.length < 6) {
          setError('New password must be at least 6 characters.');
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          return;
        }
        const res = await updateUserPassword(password);
        if (res.ok) {
          setSuccessMsg('Password updated successfully! Redirecting to login...');
          setPassword('');
          setConfirmPassword('');
          setTimeout(() => setMode('student-login'), 1500);
        } else {
          setError(res.error);
        }
        return;
      }

      if (mode === 'admin-login') {
        const res = await loginAdmin(email, password);
        if (res.ok) {
          navigate('/admin');
        } else {
          setError(res.error);
        }
        return;
      }

      if (mode === 'student-login') {
        const res = await loginStudent(email, password);
        if (res.ok) {
          navigate('/student');
        } else {
          setError(res.error);
        }
        return;
      }

      if (mode === 'student-signup') {
        if (!name.trim()) {
          setError('Full name is required.');
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          return;
        }
        const res = await signupStudent({ name, email, phone, institution, background, password });
        if (res.ok) {
          navigate('/student');
        } else {
          setError(res.error);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="lms-auth-page">
      <div className="lms-auth-card">
        <div className="lms-auth-visual">
          <div>
            <Link
              to="/"
              className="lms-btn lms-btn-sm"
              style={{ marginBottom: 26, display: 'inline-flex' }}
            >
              <FaArrowLeft /> Back to Website
            </Link>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <div className="lms-brand-icon">
                <FaMicrochip />
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', letterSpacing: '0.08em' }}>
                  {data.settings.academyName}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--gold-400)' }}>
                  {data.settings.tagline}
                </div>
              </div>
            </div>
            <h2>
              Master <span className="gold-text">VLSI & Silicon</span> Engineering
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem' }}>
              Access structured RTL Design, UVM Verification, Physical Design, STA, and Analog IC
              courses with live sessions, labs, quizzes, and verified certificates.
            </p>
            <ul className="lms-auth-feature-list">
              <li><FaCheckCircle /> Unified Student & Super Admin Portal</li>
              <li><FaCheckCircle /> Real-time Progress, Quizzes & Grading</li>
              <li><FaCheckCircle /> Live Class Schedules & Lab Resources</li>
              <li><FaCheckCircle /> Clean Storage — Zero Fake Demo Data</li>
            </ul>
          </div>

          <div style={{ marginTop: 32, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {currentUser ? (
              <div style={{ color: 'var(--gold-300)' }}>
                Currently signed in as <strong>{currentUser.name}</strong> ({currentUser.role}).{' '}
                <Link
                  to={currentUser.role === 'admin' ? '/admin' : '/student'}
                  style={{ textDecoration: 'underline', color: 'var(--gold-400)' }}
                >
                  Open Dashboard
                </Link>
              </div>
            ) : (
              <span>Powered by Supabase Auth &amp; Realtime Cloud Storage.</span>
            )}
          </div>
        </div>

        <div className="lms-auth-form-pane">
          <div className="lms-tabs" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' }}>
            <button
              type="button"
              className={`lms-tab ${mode === 'student-login' ? 'active' : ''}`}
              onClick={() => setMode('student-login')}
            >
              <FaUserGraduate style={{ marginRight: 5 }} /> Student
            </button>
            <button
              type="button"
              className={`lms-tab ${mode === 'student-signup' ? 'active' : ''}`}
              onClick={() => setMode('student-signup')}
            >
              <FaUserPlus style={{ marginRight: 5 }} /> Sign Up
            </button>
            <button
              type="button"
              className={`lms-tab ${mode === 'admin-login' ? 'active' : ''}`}
              onClick={() => setMode('admin-login')}
            >
              <FaShieldAlt style={{ marginRight: 5 }} /> Admin
            </button>
          </div>

          <h3 style={{ marginBottom: 6 }}>
            {mode === 'admin-login' && 'Super Admin Sign In'}
            {mode === 'student-login' && 'Student Portal Login'}
            {mode === 'student-signup' && 'Create Student Account'}
            {mode === 'forgot-password' && 'Forgot Password'}
            {mode === 'reset-password' && 'Set New Password'}
          </h3>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 20 }}>
            {mode === 'admin-login' && 'Manage VLSI courses, students, batches, quizzes, payments & settings.'}
            {mode === 'student-login' && 'Sign in with your registered student email and password.'}
            {mode === 'student-signup' && 'Register your student account to enroll in VLSI courses.'}
            {mode === 'forgot-password' && 'Enter your account email and we will send you a secure Supabase password reset link.'}
            {mode === 'reset-password' && 'Enter and confirm your new password below.'}
          </p>

          {error && <div className="lms-error-banner">{error}</div>}
          {successMsg && (
            <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.35)', color: '#86efac', fontSize: '0.88rem', marginBottom: 14 }}>
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'student-signup' && (
              <>
                <div className="lms-field">
                  <label>Full Name *</label>
                  <input
                    className="lms-input"
                    required
                    placeholder="e.g. Md. Rahim Uddin"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="lms-form-grid">
                  <div className="lms-field">
                    <label>Phone Number</label>
                    <input
                      className="lms-input"
                      placeholder="+880 1..."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="lms-field">
                    <label>University / Company</label>
                    <input
                      className="lms-input"
                      placeholder="e.g. BUET / EEE"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            {mode !== 'reset-password' && (
              <div className="lms-field">
                <label>Email Address *</label>
                <input
                  className="lms-input"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            )}

            {mode !== 'forgot-password' && (
              <div className="lms-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label>{mode === 'reset-password' ? 'New Password *' : 'Password *'}</label>
                  {(mode === 'student-login' || mode === 'admin-login') && (
                    <button
                      type="button"
                      onClick={() => setMode('forgot-password')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--gold-400)',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        textDecoration: 'underline',
                      }}
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    className="lms-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    style={{ paddingRight: 42 }}
                    placeholder={mode === 'reset-password' ? 'Enter new password (min 6 chars)' : 'Enter password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      fontSize: '0.95rem',
                    }}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>
            )}

            {(mode === 'student-signup' || mode === 'reset-password') && (
              <div className="lms-field">
                <label>Confirm Password *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="lms-input"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    style={{ paddingRight: 42 }}
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      fontSize: '0.95rem',
                    }}
                  >
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'student-signup' && (
              <div className="lms-field">
                <label>VLSI Interest / Background</label>
                <input
                  className="lms-input"
                  placeholder="e.g. RTL Design, Physical Design, Analog"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="lms-btn lms-btn-primary"
              style={{ marginTop: 6, padding: '12px 18px' }}
            >
              {submitting ? 'Please wait...' : (
                <>
                  {mode === 'admin-login' && 'Enter Super Admin Panel'}
                  {mode === 'student-login' && 'Sign In to Student Panel'}
                  {mode === 'student-signup' && 'Create Account & Enter'}
                  {mode === 'forgot-password' && 'Send Reset Link'}
                  {mode === 'reset-password' && 'Update Password'}
                </>
              )}
            </button>
          </form>

          {(mode === 'forgot-password' || mode === 'reset-password') && (
            <div className="lms-demo-hint">
              Remembered your password?{' '}
              <button
                type="button"
                onClick={() => setMode('student-login')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--gold-400)',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Back to Sign In
              </button>
            </div>
          )}

          {mode === 'student-login' && (
            <div className="lms-demo-hint">
              New here? No student accounts exist yet until you register.{' '}
              <button
                type="button"
                onClick={() => setMode('student-signup')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--gold-400)',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Create a Student Account
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
