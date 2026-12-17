import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { patientLogin, activatePatientAccount } from '../api/patientApi';
import portalPhoto from '../../../assets/patient/patient-portal-photo.jpg';

function PatientPortalLogin() {
    const [mode, setMode] = useState('login');
    const navigate = useNavigate();

    const [loginForm, setLoginForm] = useState({ username: '', password: '' });
    const [activateForm, setActivateForm] = useState({ patientId: '', tempCode: '', username: '', password: '' });
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const res = await patientLogin(loginForm);
            const { patientId, username, token } = res.data.data;

            // Store the session the same way staff logins do (token/role/
            // username in localStorage) so axiosInstance's request
            // interceptor automatically attaches "Authorization: Bearer
            // <token>" on every following patientApi.js call. Without this,
            // the backend now correctly rejects every patient-record
            // request as unauthenticated.
            localStorage.setItem('token', token);
            localStorage.setItem('role', 'PATIENT');
            localStorage.setItem('username', username);
            localStorage.setItem('patientId', patientId);

            navigate(`/patient/${patientId}`);
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed');
        }
    };

    const handleActivate = async (e) => {
        e.preventDefault();
        setError('');
        setInfo('');
        try {
            await activatePatientAccount(activateForm);
            setInfo('Account activated successfully. You can now log in.');
            setMode('login');
            setLoginForm({ username: activateForm.username, password: '' });
        } catch (err) {
            setError(err.response?.data?.message || 'Activation failed');
        }
    };

    return (
        <div className="pl-wrapper">
            {/* Page-level styles: full-height split layout; photo panel is hidden on small screens */}
            <style>{`
                .pl-wrapper { min-height: 100vh; display: flex; }
                .pl-photo { flex: 1.15; position: relative; display: flex; flex-direction: column; justify-content: space-between; padding: 48px; color: #fff; overflow: hidden; background-size: cover; background-position: center; }
                .pl-form-panel { flex: 1; display: flex; align-items: center; justify-content: center; background: #f7f9fc; padding: 2rem; }
                .pl-form-box { width: 100%; max-width: 400px; }
                @media (max-width: 860px) { .pl-photo { display: none; } }
            `}</style>

            {/* LEFT: full-height photo panel (dark overlay keeps the text readable) */}
            <div className="pl-photo" style={{ backgroundImage: `url(${portalPhoto})` }}>
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(0deg, rgba(2,6,23,0.95) 0%, rgba(8,12,24,0.72) 45%, rgba(8,12,24,0.35) 100%)',
                }} />

                <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                        width: 36, height: 36, borderRadius: '9px', backgroundColor: '#FFFFFF', color: 'var(--color-primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '13px',
                    }}>GH</div>
                    <span style={{ fontWeight: 700, fontSize: '15px', color: '#fff' }}>Globe House Medical Center</span>
                </div>

                <div style={{ position: 'relative', zIndex: 1, maxWidth: '520px' }}>
                    <div style={{
                        width: '52px', height: '52px', borderRadius: '14px',
                        backgroundColor: 'rgba(255,255,255,0.15)',
                        backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
                        border: '1px solid rgba(255,255,255,0.25)',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.35)',
                        marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="8" r="4" />
                            <path d="M6 21v-2a6 6 0 0 1 12 0v2" />
                        </svg>
                    </div>

                    <div style={{
                        backgroundColor: 'rgba(8,12,24,0.82)',
                        backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '16px',
                        padding: '24px 26px',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.35)',
                    }}>
                        {/* explicit white: the global h3 colour is dark and was invisible on this panel */}
                        <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, marginBottom: '8px', letterSpacing: '-0.01em', color: '#FFFFFF' }}>Your Health, In One Place</h3>
                        <p style={{ fontSize: 'var(--font-size-base)', color: 'rgba(255,255,255,0.92)', lineHeight: '1.6', margin: 0 }}>
                            View your medical history, track upcoming follow-ups, and keep your contact details up to date &mdash; securely.
                        </p>
                    </div>
                </div>
            </div>

            {/* RIGHT: form panel (same look as the staff login) */}
            <div className="pl-form-panel">
                <div className="pl-form-box">
                    <Link to="/" className="btn btn-secondary btn-sm" style={{ marginBottom: '1.5rem', backgroundColor: '#E1EDFB', borderColor: '#9CC0EA', color: 'var(--color-primary-dark)' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M19 12H5" />
                            <path d="M12 19l-7-7 7-7" />
                        </svg>
                        Back to Home
                    </Link>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '2rem' }}>
                        <div style={{
                            width: 32, height: 32, borderRadius: '8px', backgroundColor: 'var(--color-primary)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                            color: '#fff', fontWeight: 700, fontSize: '0.8rem',
                        }}>GH</div>
                        <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--color-text-primary)' }}>Globe House Medical Center</span>
                    </div>

                    <h2 style={{ fontSize: '1.6rem', marginBottom: '0.35rem' }}>
                        {mode === 'login' ? 'Patient Log In' : 'Activate Your Account'}
                    </h2>
                    <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '1.75rem' }}>
                        {mode === 'login'
                            ? 'Welcome back. View your health information securely.'
                            : 'Use the access code given to you at the clinic to set up your login.'}
                    </p>

                    {error && <p style={{ fontSize: '12px', color: 'var(--color-danger)', marginBottom: '14px' }}>{error}</p>}
                    {info && <p style={{ fontSize: '12px', color: 'var(--color-success)', marginBottom: '14px' }}>{info}</p>}

                    {mode === 'login' ? (
                        <form onSubmit={handleLogin}>
                            <div className="form-group" style={{ marginBottom: '14px' }}>
                                <label>Username</label>
                                <input className="input" value={loginForm.username} onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} required />
                            </div>
                            <div className="form-group" style={{ marginBottom: '18px' }}>
                                <label>Password</label>
                                <input className="input" type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} required />
                            </div>
                            <button className="btn btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center' }}>Log In</button>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '22px 0 14px' }}>
                                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--color-border)' }} />
                                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>First time here?</span>
                                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--color-border)' }} />
                            </div>
                            <button type="button" className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', backgroundColor: '#E1EDFB', borderColor: '#9CC0EA', color: 'var(--color-primary-dark)' }} onClick={() => { setMode('activate'); setError(''); setInfo(''); }}>
                                Activate your account
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleActivate}>
                            <div className="form-group" style={{ marginBottom: '12px' }}>
                                <label>Patient ID</label>
                                <input className="input" placeholder="e.g. PT-2026-0001" value={activateForm.patientId} onChange={(e) => setActivateForm({ ...activateForm, patientId: e.target.value })} required />
                            </div>
                            <div className="form-group" style={{ marginBottom: '12px' }}>
                                <label>Access Code</label>
                                <input className="input" placeholder="6-digit code from clinic" value={activateForm.tempCode} onChange={(e) => setActivateForm({ ...activateForm, tempCode: e.target.value })} required />
                            </div>
                            <div className="form-group" style={{ marginBottom: '12px' }}>
                                <label>Choose a Username</label>
                                <input className="input" value={activateForm.username} onChange={(e) => setActivateForm({ ...activateForm, username: e.target.value })} required />
                            </div>
                            <div className="form-group" style={{ marginBottom: '18px' }}>
                                <label>Choose a Password</label>
                                <input className="input" type="password" value={activateForm.password} onChange={(e) => setActivateForm({ ...activateForm, password: e.target.value })} required />
                            </div>
                            <button className="btn btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center' }}>Activate Account</button>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '22px 0 14px' }}>
                                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--color-border)' }} />
                                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Already activated?</span>
                                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--color-border)' }} />
                            </div>
                            <button type="button" className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', backgroundColor: '#E1EDFB', borderColor: '#9CC0EA', color: 'var(--color-primary-dark)' }} onClick={() => { setMode('login'); setError(''); setInfo(''); }}>
                                Log in
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}

export default PatientPortalLogin;