import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const ROLE_LABEL = {
    receptionist: 'RECEPTIONIST',
    doctor: 'DOCTOR',
    nurse: 'NURSE',
    branchmanager: 'BRANCH MANAGER',
    administrator: 'ADMINISTRATOR',
};

function Topbar({ title = 'Dashboard', role = 'receptionist' }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);
    const navigate = useNavigate();
    const username = localStorage.getItem('username') || '';

    useEffect(() => {
        function handleClickOutside(e) {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('username');
        localStorage.removeItem('staffId');
        navigate('/login');
    };

    return (
        <div className="topbar">
            <h2 className="topbar-title">{title}</h2>
            <div className="topbar-actions">
                <div ref={menuRef} style={{ position: 'relative' }}>
                    <button
                        onClick={() => setMenuOpen((o) => !o)}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '10px',
                            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                        }}
                    >
                        <div style={{
                            width: 34, height: 34, borderRadius: '50%',
                            backgroundColor: '#FFFFFF', color: '#0B4C9C',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 'var(--font-size-xs)', fontWeight: 700,
                            boxShadow: '0 0 0 2px rgba(255,255,255,0.45)',
                        }}>
                            {(username || role).charAt(0).toUpperCase()}
                        </div>
                        <div style={{ textAlign: 'left' }}>
                            <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: '#FFFFFF' }}>{username || ROLE_LABEL[role] || role}</div>
                            <div style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.06em', color: '#BFDBFE' }}>{ROLE_LABEL[role] || role}</div>
                        </div>
                    </button>

                    {menuOpen && (
                        <div
                            style={{
                                position: 'absolute', right: 0, top: '44px', minWidth: '180px',
                                background: 'white', border: '1px solid var(--color-border, #e2e8f0)',
                                borderRadius: 'var(--radius-md, 8px)', boxShadow: 'var(--shadow-md, 0 4px 12px rgba(0,0,0,0.1))',
                                zIndex: 50, overflow: 'hidden',
                            }}
                        >
                            <Link
                                to="/profile"
                                onClick={() => setMenuOpen(false)}
                                style={{
                                    display: 'block', padding: '10px 14px', fontSize: '13px',
                                    color: 'inherit', textDecoration: 'none',
                                }}
                            >
                                My Profile
                            </Link>
                            <button
                                onClick={handleLogout}
                                style={{
                                    display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px',
                                    fontSize: '13px', color: '#dc2626', background: 'none', border: 'none',
                                    borderTop: '1px solid var(--color-border, #e2e8f0)', cursor: 'pointer',
                                }}
                            >
                                Log Out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Topbar;