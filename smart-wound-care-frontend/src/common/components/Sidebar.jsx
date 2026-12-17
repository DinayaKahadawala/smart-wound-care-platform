import { NavLink } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';

// Small stroke-style icons (same visual language as the icon set already
// used on the Analytics dashboard cards) so each nav item has a simple,
// consistent glyph instead of being plain text.
const ICONS = {
    dashboard: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="9"></rect>
            <rect x="14" y="3" width="7" height="5"></rect>
            <rect x="14" y="12" width="7" height="9"></rect>
            <rect x="3" y="16" width="7" height="5"></rect>
        </svg>
    ),
    register: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <line x1="19" y1="8" x2="19" y2="14"></line>
            <line x1="16" y1="11" x2="22" y2="11"></line>
        </svg>
    ),
    search: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
    ),
    followup: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
        </svg>
    ),
    doctor: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
    ),
    appointment: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
            <path d="M9 16l2 2 4-4"></path>
        </svg>
    ),
    checkin: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 11l3 3L22 4"></path>
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
        </svg>
    ),
    queue: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
    ),
    visit: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
        </svg>
    ),
    billing: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2"></rect>
            <line x1="12" y1="8" x2="12" y2="16"></line>
            <line x1="8" y1="12" x2="16" y2="12"></line>
        </svg>
    ),
    records: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="8" y1="13" x2="16" y2="13"></line>
            <line x1="8" y1="17" x2="16" y2="17"></line>
        </svg>
    ),
    wound: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z"></path>
        </svg>
    ),
    history: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3v5h5"></path>
            <path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"></path>
            <path d="M12 7v5l4 2"></path>
        </svg>
    ),
    consent: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 12l2 2 4-4"></path>
            <path d="M12 3a9 9 0 1 0 9 9"></path>
            <path d="M12 3v9h9"></path>
        </svg>
    ),
    staff: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
    ),
    reports: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
    ),
    analytics: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
        </svg>
    ),
};

const NAV_BY_ROLE = {
    receptionist: [
        { label: 'Dashboard', path: '/receptionist', end: true, icon: 'dashboard' },
        { label: 'Register Patient', path: '/receptionist/patients/register', end: true, icon: 'register' },
        { label: 'Search Patients', path: '/receptionist/patients', end: true, icon: 'search' },
        { label: 'Follow-Ups', path: '/receptionist/follow-ups', end: true, icon: 'followup' },
        { label: 'Doctor Availability', path: '/receptionist/doctor-availability', icon: 'doctor' },
        { label: 'Appointments', path: '/receptionist/appointments', icon: 'appointment' },
        { label: 'Patient Check-In', path: '/receptionist/check-in', icon: 'checkin' },
        { label: 'Waiting Queue', path: '/receptionist/waiting-queue', icon: 'queue' },
        { label: 'Visit Dashboard', path: '/receptionist/visit-dashboard', icon: 'visit' },
        { label: 'Billing & Invoices', path: '/receptionist/billing', end: true, icon: 'billing' },
    ],
    doctor: [
        { label: 'Dashboard', path: '/doctor', end: true, icon: 'dashboard' },
        { label: 'Search Patient', path: '/doctor/patients', end: true, icon: 'search' },
        { label: 'Medical Records', path: '/doctor/medical-records', end: true, icon: 'records' },
        { label: 'Follow-ups', path: '/doctor/follow-ups', end: true, icon: 'followup' },
        { label: 'Doctor Queue', path: '/doctor/queue', icon: 'queue' },
        { label: 'Wound Care', path: '/clinical', icon: 'wound' },
        { label: 'Wound Cases', path: '/patients', icon: 'wound' },
        { label: 'Patient History', path: '/history', icon: 'history' },
    ],
    nurse: [
        { label: 'Dashboard', path: '/nurse', end: true, icon: 'dashboard' },
        { label: 'Patient Search', path: '/nurse/patients', end: true, icon: 'search' },
        { label: 'Consent Forms', path: '/nurse/consent-forms', end: true, icon: 'consent' },
        { label: 'Wound Care', path: '/clinical', icon: 'wound' },
        { label: 'Wound Cases', path: '/patients', icon: 'wound' },
        { label: 'Patient History', path: '/history', icon: 'history' },
    ],
    // Branch Manager: monitoring, reporting and approvals — no clinical work.
    // Staff Management is deliberately NOT listed here: SecurityConfig
    // restricts /api/staff/** to ADMINISTRATOR only, so a Branch Manager
    // hitting that page would just get 403s.
    branchmanager: [
        { label: 'Dashboard', path: '/branchmanager', end: true, icon: 'dashboard' },
        { label: 'Patient Records', path: '/branchmanager/patients', end: true, icon: 'records' },
        { label: 'Billing & Invoices', path: '/branchmanager/billing', end: true, icon: 'billing' },
        { label: 'Reports', path: '/branchmanager/reports', end: true, icon: 'reports' },
        { label: 'Analytics', path: '/branchmanager/analytics', end: true, icon: 'analytics' },
    ],
    administrator: [
        { label: 'Dashboard', path: '/administrator', end: true, icon: 'dashboard' },
        { label: 'Staff Management', path: '/administrator/staff', end: true, icon: 'staff' },
        { label: 'Billing & Invoicing', path: '/administrator/billing', end: true, icon: 'billing' },
        { label: 'Reports', path: '/administrator/reports', end: true, icon: 'reports' },
        { label: 'Analytics', path: '/administrator/analytics', end: true, icon: 'analytics' },
        { label: 'Consent Records', path: '/administrator/consents', end: true, icon: 'consent' },
    ],
};

const ROLE_LABEL = {
    receptionist: 'Receptionist',
    doctor: 'Doctor',
    nurse: 'Nurse',
    branchmanager: 'Branch Manager',
    administrator: 'Administrator',
};

function Sidebar({ role = 'receptionist' }) {
    const navItems = NAV_BY_ROLE[role] || [];
    const navigate = useNavigate();
    const username = localStorage.getItem('username') || '';

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('username');
        localStorage.removeItem('staffId');
        navigate('/login');
    };

    return (
        <div className="sidebar">
            <div>
                <div className="sidebar-logo" style={{ display: 'flex', alignItems: 'center', gap: '10px', lineHeight: 1.25 }}>
                    <span style={{
                        width: 34, height: 34, borderRadius: '8px', flexShrink: 0,
                        backgroundColor: 'var(--color-primary)', color: '#FFFFFF',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 'var(--font-size-xs)', fontWeight: 700,
                    }}>GH</span>
                    <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>Globe House<br />Medical Center</span>
                </div>
                <nav className="sidebar-nav">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.label}
                            to={item.path}
                            end={item.end}
                            className={({ isActive }) => isActive ? 'sidebar-item active' : 'sidebar-item'}
                        >
                            <span className="sidebar-item-icon">{ICONS[item.icon]}</span>
                            {item.label}
                        </NavLink>
                    ))}
                </nav>
            </div>

            <div className="sidebar-footer">
                <div style={{ color: 'white', fontSize: 'var(--font-size-base)' }}>
                    {username || ROLE_LABEL[role]}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', marginBottom: '10px' }}>{ROLE_LABEL[role]}</div>
                <button
                    onClick={handleLogout}
                    style={{
                        width: '100%', padding: '8px 10px', fontSize: '13px', fontWeight: 600,
                        color: 'white', background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.2)', borderRadius: 'var(--radius-md, 6px)',
                        cursor: 'pointer',
                    }}
                >
                    Log Out
                </button>
            </div>
        </div>
    );
}

export default Sidebar;