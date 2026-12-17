import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axiosInstance from '../../../common/api/axiosInstance';
import loginPhoto from '../../../assets/auth/login-photo.png';
import './StaffLogin.css';

const ROLE_HOME = {
    RECEPTIONIST: '/receptionist',
    DOCTOR: '/doctor',
    NURSE: '/nurse',
    BRANCH_MANAGER: '/branchmanager',
    ADMINISTRATOR: '/administrator',
};

function StaffLogin() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!username.trim() || !password.trim()) {
            setError('Please enter your username and password.');
            return;
        }
        try {
            setLoading(true);
            const res = await axiosInstance.post('/auth/login', { username: username.trim(), password });
            const { token, role, username: uname, staffId } = res.data;
            localStorage.setItem('token', token);
            localStorage.setItem('role', role);
            localStorage.setItem('username', uname);
            localStorage.setItem('staffId', staffId);
            navigate(ROLE_HOME[role] || '/');
        } catch (err) {
            setError(err.response?.data?.message || 'Invalid username or password.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="staff-login-wrapper">
            {/* ===== LEFT: FORM ===== */}
            <div className="staff-login-form-panel">
                <div className="staff-login-form-box">
                    <Link to="/" className="btn btn-secondary btn-sm" style={{ marginBottom: '1.5rem', backgroundColor: '#E1EDFB', borderColor: '#9CC0EA', color: 'var(--color-primary-dark)' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M19 12H5" />
                            <path d="M12 19l-7-7 7-7" />
                        </svg>
                        Back to Home
                    </Link>

                    <div className="staff-login-brand">
                        <div className="staff-login-brand-mark">GH</div>
                        <span>Globe House Medical Center</span>
                    </div>

                    <h1>Staff Log in</h1>
                    <p className="staff-login-subtitle">Welcome back to the patient care system.</p>

                    <form onSubmit={handleSubmit}>
                        <div className="staff-login-field">
                            <label>Username</label>
                            <div className="staff-login-input-wrap">
                <span className="staff-login-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                                <input
                                    type="text"
                                    placeholder="Enter your username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    autoFocus
                                />
                            </div>
                        </div>

                        <div className="staff-login-field">
                            <div className="staff-login-field-label-row">
                                <label>Password</label>
                            </div>
                            <div className="staff-login-input-wrap">
                <span className="staff-login-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                <button
                                    type="button"
                                    className="staff-login-eye-btn"
                                    onClick={() => setShowPassword((s) => !s)}
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? '🙈' : '👁'}
                                </button>
                            </div>
                        </div>

                        {error && <p className="staff-login-error">{error}</p>}

                        <button type="submit" className="staff-login-submit-btn" disabled={loading}>
                            {loading ? 'Signing in…' : 'Log in'}
                        </button>
                    </form>

                    <div className="staff-login-divider" />

                    <p className="staff-login-footnote">
                        Access is provisioned by your administrator. Contact reception if you need an account.
                    </p>
                </div>
            </div>

            {/* ===== RIGHT: BRAND PHOTO PANEL ===== */}
            <div className="staff-login-brand-panel" style={{ backgroundImage: `url(${loginPhoto})` }}>
                <div className="staff-login-brand-overlay" />
                <div className="staff-login-brand-content">
                    <h3>Connected Patient Records</h3>
                    <p>Registration, medical history and follow-up care in one secure system.</p>
                    <div className="staff-login-badge">🔒 Role-based secure access</div>
                </div>
            </div>
        </div>
    );
}

export default StaffLogin;