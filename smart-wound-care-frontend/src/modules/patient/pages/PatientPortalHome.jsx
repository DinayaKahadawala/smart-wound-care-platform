import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
    Activity, CalendarClock, FileText, ShieldCheck, Bell,
    TrendingDown, TrendingUp, Clock, Stethoscope, Lock, LogOut, Pencil,
} from 'lucide-react';
import {
    getPatientById, updatePatient, getMedicalHistory, getFollowUps, changePatientPassword,
    getConsents, patientWithdrawConsent,
    getWoundCasesForPatient, getWoundAssessments,
    getPatientAppointments, getPatientQueueEntries,
} from '../api/patientApi';
import axiosInstance from '../../../common/api/axiosInstance';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import Badge from '../../../common/components/Badge';

const TABS = ['Profile', 'Healing Progress', 'Appointments', 'Medical History', 'Consent', 'Follow-ups'];

const badgeType = (status) => {
    if (status === 'COMPLETED') return 'success';
    if (status === 'MISSED') return 'danger';
    if (status === 'SCHEDULED') return 'info';
    return 'warning';
};

const appointmentBadgeType = (status) => {
    if (status === 'COMPLETED') return 'success';
    if (status === 'CANCELLED' || status === 'NO_SHOW') return 'danger';
    if (status === 'RESCHEDULED') return 'warning';
    return 'info'; // SCHEDULED
};

const woundStatusColors = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'new' || s === 'active') return { bg: '#e0f2fe', text: '#0369a1' };
    if (s === 'under assessment') return { bg: '#f3e8ff', text: '#7e22ce' };
    if (s === 'under treatment') return { bg: '#ffedd5', text: '#c2410c' };
    if (s === 'follow-up required') return { bg: '#fef9c3', text: '#a16207' };
    if (s === 'healing') return { bg: '#ccfbf1', text: '#0f766e' };
    if (s === 'healed') return { bg: '#dcfce7', text: '#15803d' };
    return { bg: '#f1f5f9', text: '#475569' };
};

function getInitials(first, last) {
    return `${(first || ' ').charAt(0)}${(last || ' ').charAt(0)}`.toUpperCase();
}

function formatWoundId(c) {
    if (!c) return '';
    return c.woundId && /^W-\d+$/i.test(c.woundId.trim()) ? c.woundId.trim().toUpperCase() : `W-${String(c.id).padStart(3, '0')}`;
}

function formatDate(d) {
    if (!d) return '-';
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return d;
    return date.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatTime(t) {
    if (!t) return '-';
    // appointmentTime arrives as "HH:mm:ss"
    const [h, m] = t.split(':');
    const hour = parseInt(h, 10);
    const period = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${hour12}:${m} ${period}`;
}

function isSameLocalDay(isoDateTime) {
    if (!isoDateTime) return false;
    const d = new Date(isoDateTime);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

function daysUntil(dateStr) {
    if (!dateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dateStr);
    due.setHours(0, 0, 0, 0);
    return Math.round((due - today) / (1000 * 60 * 60 * 24));
}

function PatientPortalHome() {
    const { patientId } = useParams();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('Profile');
    const [patient, setPatient] = useState(null);
    const [history, setHistory] = useState(null);
    const [followUps, setFollowUps] = useState([]);
    const [editMode, setEditMode] = useState(false);
    const [showPasswordForm, setShowPasswordForm] = useState(false);
    const [form, setForm] = useState({});
    const [phoneError, setPhoneError] = useState('');
    const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [consents, setConsents] = useState([]);

    // Healing Progress
    const [woundCases, setWoundCases] = useState([]);
    const [selectedWoundCaseId, setSelectedWoundCaseId] = useState(null);
    const [assessments, setAssessments] = useState([]);
    const [progressLoading, setProgressLoading] = useState(false);

    // Notifications (reminders + queue updates stored in the notifications table)
    const [notifications, setNotifications] = useState([]);
    const [notificationsLoading, setNotificationsLoading] = useState(false);

    // Appointments
    const [appointments, setAppointments] = useState([]);
    const [queueEntries, setQueueEntries] = useState([]);

    useEffect(() => {
        // Every call this page makes now requires a real token (see the
        // backend security fix), and the token only proves you ARE
        // localStorage's 'patientId' — not necessarily the :patientId in
        // this page's URL. Rather than let the API calls fail one-by-one
        // with 403s, bounce straight back to login if there's no session,
        // or if this URL doesn't belong to the logged-in patient.
        const token = localStorage.getItem('token');
        const storedPatientId = localStorage.getItem('patientId');
        if (!token || localStorage.getItem('role') !== 'PATIENT' || storedPatientId !== patientId) {
            navigate('/patient');
            return;
        }
        fetchAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [patientId]);

    useEffect(() => {
        if (selectedWoundCaseId) {
            fetchAssessments(selectedWoundCaseId);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedWoundCaseId]);

    // Kept separate from fetchAll so a notifications failure can never break the
    // rest of the portal: on any error the panel simply shows "no notifications".
    const loadNotifications = async () => {
        setNotificationsLoading(true);
        try {
            const res = await axiosInstance.get(`/notifications/patient/${patientId}`);
            const list = Array.isArray(res.data) ? res.data : [];
            list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setNotifications(list);
        } catch (err) {
            setNotifications([]);
        } finally {
            setNotificationsLoading(false);
        }
    };

    const markNotificationRead = async (id) => {
        try {
            await axiosInstance.put(`/notifications/${id}/read`);
            setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readStatus: true } : n)));
        } catch (err) {
            // leave it unread; nothing else on the page depends on this
        }
    };

    const markAllNotificationsRead = async () => {
        const unread = notifications.filter((n) => !n.readStatus);
        await Promise.allSettled(unread.map((n) => markNotificationRead(n.id)));
    };

    const fetchAll = async () => {
        loadNotifications();
        setLoading(true);
        try {
            const [pRes, hRes, fRes, cRes, wRes, aRes, qRes] = await Promise.allSettled([
                getPatientById(patientId),
                getMedicalHistory(patientId),
                getFollowUps(patientId),
                getConsents(patientId),
                getWoundCasesForPatient(patientId),
                getPatientAppointments(patientId),
                getPatientQueueEntries(patientId),
            ]);

            if (pRes.status === 'fulfilled') {
                setPatient(pRes.value.data.data);
                setForm(pRes.value.data.data);
            } else {
                setError('Failed to load your information');
            }
            if (hRes.status === 'fulfilled') {
                setHistory(hRes.value.data.data.length > 0 ? hRes.value.data.data[0] : null);
            }
            if (fRes.status === 'fulfilled') {
                setFollowUps(fRes.value.data.data);
            }
            if (cRes.status === 'fulfilled') {
                setConsents(cRes.value.data.data);
            }
            if (wRes.status === 'fulfilled') {
                const cases = wRes.value.data || [];
                setWoundCases(cases);
                if (cases.length > 0) setSelectedWoundCaseId(cases[0].id);
            }
            if (aRes.status === 'fulfilled') {
                setAppointments(aRes.value.data || []);
            }
            if (qRes.status === 'fulfilled') {
                setQueueEntries(qRes.value.data || []);
            }
        } catch (err) {
            setError('Failed to load your information');
        } finally {
            setLoading(false);
        }
    };

    const fetchAssessments = async (woundCaseId) => {
        setProgressLoading(true);
        try {
            const res = await getWoundAssessments(woundCaseId);
            const sorted = [...(res.data || [])].sort((a, b) => new Date(a.assessmentDate) - new Date(b.assessmentDate));
            setAssessments(sorted);
        } catch (err) {
            setAssessments([]);
        } finally {
            setProgressLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        // Contact number: digits only, max 10
        if (name === 'contactNumber') {
            setForm({ ...form, contactNumber: value.replace(/[^0-9]/g, '').slice(0, 10) });
            if (phoneError) setPhoneError('');
            return;
        }
        setForm({ ...form, [name]: value });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        setError('');
        if (!/^[0-9]{10}$/.test(form.contactNumber || '')) {
            setPhoneError('Contact number must be exactly 10 digits');
            return;
        }
        setPhoneError('');
        try {
            const res = await updatePatient(patientId, {
                contactNumber: form.contactNumber,
                address: form.address,
            });
            setPatient(res.data.data);
            setSuccess('Your contact details have been updated.');
            setEditMode(false);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update contact details');
        }
    };

    const handlePatientWithdraw = async (consentId) => {
        if (!window.confirm('Withdraw this consent? This will permanently remove it from your record. You can discuss this with clinic staff if needed.')) return;
        try {
            await patientWithdrawConsent(patientId, consentId);
            setSuccess('Consent withdrawn and removed.');
            fetchAll();
        } catch (err) {
            setError('Failed to withdraw consent');
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (pwForm.newPassword !== pwForm.confirmPassword) {
            setError('New passwords do not match');
            return;
        }

        try {
            await changePatientPassword({
                patientId,
                currentPassword: pwForm.currentPassword,
                newPassword: pwForm.newPassword,
            });
            setSuccess('Password updated successfully.');
            setShowPasswordForm(false);
            setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to change password');
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('username');
        localStorage.removeItem('patientId');
        navigate('/patient');
    };

    // Nearest upcoming (not completed/missed) follow-up, for the alert banner
    const upcomingFollowUp = useMemo(() => {
        const active = followUps
            .filter((f) => f.status !== 'COMPLETED' && f.status !== 'MISSED')
            .map((f) => ({ ...f, daysAway: daysUntil(f.dueDate) }))
            .filter((f) => f.daysAway !== null && f.daysAway <= 7)
            .sort((a, b) => a.daysAway - b.daysAway);
        return active.length > 0 ? active[0] : null;
    }, [followUps]);

    // Today's queue token, if the patient has checked in today
    const todaysToken = useMemo(() => {
        return queueEntries.find((q) => isSameLocalDay(q.checkedInAt)) || null;
    }, [queueEntries]);

    const selectedWoundCase = woundCases.find((c) => c.id === selectedWoundCaseId) || null;

    const chartData = assessments.map((a) => ({
        date: new Date(a.assessmentDate).toLocaleDateString([], { month: 'short', day: 'numeric' }),
        area: a.area != null ? a.area : parseFloat(((a.length || 0) * (a.width || 0)).toFixed(2)),
        length: a.length,
        width: a.width,
        pain: a.painLevel,
    }));
    const initialArea = chartData.length > 0 ? chartData[0].area : 0;
    const currentArea = chartData.length > 0 ? chartData[chartData.length - 1].area : 0;
    const areaReduction = initialArea > 0 ? (((initialArea - currentArea) / initialArea) * 100).toFixed(1) : 0;

    if (loading) return <div style={{ padding: '40px' }}><Loader /></div>;
    if (!patient) return <div style={{ padding: '40px' }}><ErrorMessage message={error || 'Patient not found'} /></div>;

    return (
        <div style={{ minHeight: '100vh', backgroundColor: 'var(--color-page-bg, var(--color-bg))' }}>
            <div className="portal-header" style={{
                padding: '14px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                        width: 30, height: 30, borderRadius: '8px', backgroundColor: '#FFFFFF',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="#0B4C9C">
                            <path d="M19 10.5h-5.5V5c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v5.5H5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5h5.5V19c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-5.5H19c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5z" />
                        </svg>
                    </div>
                    <span className="portal-header-title">Globe House Medical Center &mdash; Patient Portal</span>
                </div>
                <button className="btn btn-secondary" onClick={handleLogout} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <LogOut size={15} /> Log out
                </button>
            </div>

            <div style={{ maxWidth: '1280px', margin: '32px auto', padding: '0 24px 48px' }}>
                {/* Patient identity bar */}
                <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px',
                    marginBottom: '24px', paddingBottom: '20px', borderBottom: '1px solid var(--color-border)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{
                            width: 56, height: 56, borderRadius: '50%', backgroundColor: 'var(--color-primary)',
                            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '18px', fontWeight: 700, flexShrink: 0,
                            border: '2px solid white', boxShadow: '0 0 0 1px var(--color-border)',
                        }}>
                            {getInitials(patient.firstName, patient.lastName)}
                        </div>
                        <div>
                            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                                Welcome back, {patient.firstName}
                            </h1>
                            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                                Patient ID #{patient.patientId}
                                {patient.dateOfBirth && <> &bull; DOB: {formatDate(patient.dateOfBirth)}</>}
                            </p>
                        </div>
                    </div>
                    {upcomingFollowUp && (
                        <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', borderRadius: '20px',
                            fontSize: '12px', fontWeight: 600,
                            background: upcomingFollowUp.daysAway < 0 ? 'var(--color-danger-bg)' : 'var(--color-warning-bg)',
                            color: upcomingFollowUp.daysAway < 0 ? 'var(--color-danger)' : 'var(--color-warning)',
                            border: `1px solid ${upcomingFollowUp.daysAway < 0 ? '#fecaca' : '#fde68a'}`,
                        }}>
                            {upcomingFollowUp.daysAway < 0 ? 'Follow-up Overdue' : 'Follow-up Due Soon'}
                        </span>
                    )}
                </div>

                {/* Upcoming follow-up alert */}
                {upcomingFollowUp && (
                    <div style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap',
                        background: upcomingFollowUp.daysAway < 0 ? 'var(--color-danger-bg)' : 'var(--color-warning-bg)',
                        border: `1px solid ${upcomingFollowUp.daysAway < 0 ? '#fecaca' : '#fde68a'}`,
                        borderRadius: 'var(--radius-md)', padding: '16px 20px', marginBottom: '24px',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                            <Bell size={18} color={upcomingFollowUp.daysAway < 0 ? 'var(--color-danger)' : 'var(--color-warning)'} style={{ flexShrink: 0, marginTop: '2px' }} />
                            <div>
                                <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: upcomingFollowUp.daysAway < 0 ? 'var(--color-danger)' : 'var(--color-warning)' }}>
                                    {upcomingFollowUp.daysAway < 0
                                        ? `Follow-up overdue: ${upcomingFollowUp.reason}`
                                        : upcomingFollowUp.daysAway === 0
                                            ? `Follow-up due today: ${upcomingFollowUp.reason}`
                                            : `Upcoming follow-up in ${upcomingFollowUp.daysAway} day${upcomingFollowUp.daysAway === 1 ? '' : 's'}: ${upcomingFollowUp.reason}`}
                                </p>
                                <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                                    Due {formatDate(upcomingFollowUp.dueDate)}. See the Follow-ups tab for details, or Appointments if it's already booked.
                                </p>
                            </div>
                        </div>
                        <button type="button" className="btn btn-secondary" style={{ background: 'white' }} onClick={() => setActiveTab('Follow-ups')}>
                            View Follow-ups
                        </button>
                    </div>
                )}

                <div className="tabs">
                    {TABS.map((t) => (
                        <span
                            key={t}
                            className={`tab-item ${activeTab === t ? 'active' : ''}`}
                            onClick={() => setActiveTab(t)}
                            style={{ cursor: 'pointer' }}
                        >
                            {t}
                        </span>
                    ))}
                </div>

                <ErrorMessage message={error} />
                {success && <p style={{ color: 'var(--color-success)', marginBottom: '12px', fontSize: '13px' }}>{success}</p>}

                <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <div style={{ flex: '2 1 560px', minWidth: 0 }}>

                        {activeTab === 'Profile' && (
                            <div className="card" style={{ padding: '24px' }}>
                                {!editMode && !showPasswordForm && (
                                    <>
                                        <h2 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 8px 0' }}>Personal &amp; Contact Details</h2>
                                        <div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '12px 0', fontSize: '13.5px', borderBottom: '1px solid var(--color-border)' }}>
                                                <span style={{ color: 'var(--color-text-secondary)' }}>Full Name</span>
                                                <span style={{ fontWeight: 600, textAlign: 'right' }}>{patient.firstName} {patient.lastName}</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '12px 0', fontSize: '13.5px', borderBottom: '1px solid var(--color-border)' }}>
                                                <span style={{ color: 'var(--color-text-secondary)' }}>Patient ID</span>
                                                <span style={{ fontWeight: 600, textAlign: 'right' }}>#{patient.patientId}</span>
                                            </div>
                                            {patient.dateOfBirth && (
                                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '12px 0', fontSize: '13.5px', borderBottom: '1px solid var(--color-border)' }}>
                                                    <span style={{ color: 'var(--color-text-secondary)' }}>Date of Birth</span>
                                                    <span style={{ fontWeight: 600, textAlign: 'right' }}>{formatDate(patient.dateOfBirth)}</span>
                                                </div>
                                            )}
                                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '12px 0', fontSize: '13.5px', borderBottom: '1px solid var(--color-border)' }}>
                                                <span style={{ color: 'var(--color-text-secondary)' }}>Phone Number</span>
                                                <span style={{ fontWeight: 600, textAlign: 'right' }}>{patient.contactNumber}</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '12px 0', fontSize: '13.5px', borderBottom: '1px solid var(--color-border)' }}>
                                                <span style={{ color: 'var(--color-text-secondary)' }}>Address</span>
                                                <span style={{ fontWeight: 600, textAlign: 'right' }}>{patient.address || '-'}</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '12px 0', fontSize: '13.5px', borderBottom: '1px solid var(--color-border)' }}>
                                                <span style={{ color: 'var(--color-text-secondary)' }}>Diabetic</span>
                                                <span style={{ fontWeight: 600, textAlign: 'right' }}>{patient.diabeticStatus ? 'Yes' : 'No'}</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '12px 0', fontSize: '13.5px', borderBottom: '1px solid var(--color-border)' }}>
                                                <span style={{ color: 'var(--color-text-secondary)' }}>Emergency Contact</span>
                                                <span style={{ fontWeight: 600, textAlign: 'right' }}>{patient.emergencyContactName || '-'} ({patient.emergencyContactRelation || '-'}){patient.emergencyContactNumber ? ` - ${patient.emergencyContactNumber}` : ''}</span>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', gap: '10px', marginTop: '20px', flexWrap: 'wrap' }}>
                                            <button className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }} onClick={() => setEditMode(true)}>
                                                <Pencil size={14} /> Edit Profile
                                            </button>
                                            <button className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }} onClick={() => setShowPasswordForm(true)}>
                                                <Lock size={14} /> Reset Password
                                            </button>
                                        </div>
                                    </>
                                )}

                                {editMode && (
                                    <form onSubmit={handleUpdate} style={{ textAlign: 'left' }}>
                                        <h3 style={{ fontSize: '15px', marginBottom: '16px', textAlign: 'center' }}>Edit Profile</h3>
                                        <div className="form-group" style={{ marginBottom: '12px' }}>
                                            <label>Contact Number</label>
                                            <input className="input" name="contactNumber" value={form.contactNumber || ''} onChange={handleChange} maxLength={10} inputMode="numeric" placeholder="0771234567" />
                                            {phoneError && <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-danger)' }}>{phoneError}</span>}
                                        </div>
                                        <div className="form-group" style={{ marginBottom: '16px' }}>
                                            <label>Address</label>
                                            <input className="input" name="address" value={form.address || ''} onChange={handleChange} />
                                        </div>
                                        <div style={{ display: 'flex', gap: '10px' }}>
                                            <button className="btn btn-primary" type="submit" style={{ flex: 1, justifyContent: 'center' }}>Save Changes</button>
                                            <button className="btn btn-secondary" type="button" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setEditMode(false)}>Cancel</button>
                                        </div>
                                    </form>
                                )}

                                {showPasswordForm && (
                                    <form onSubmit={handleChangePassword} style={{ textAlign: 'left' }}>
                                        <h3 style={{ fontSize: '15px', marginBottom: '4px', textAlign: 'center' }}>Reset Password</h3>
                                        <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', textAlign: 'center', marginBottom: '16px' }}>
                                            Update your login credentials
                                        </p>
                                        <div className="form-group" style={{ marginBottom: '12px' }}>
                                            <label>Current Password</label>
                                            <input className="input" type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required />
                                        </div>
                                        <div className="form-group" style={{ marginBottom: '12px' }}>
                                            <label>New Password</label>
                                            <input className="input" type="password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required />
                                        </div>
                                        <div className="form-group" style={{ marginBottom: '16px' }}>
                                            <label>Confirm New Password</label>
                                            <input className="input" type="password" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
                                        </div>
                                        <div style={{ display: 'flex', gap: '10px' }}>
                                            <button className="btn btn-primary" type="submit" style={{ flex: 1, justifyContent: 'center' }}>Update Password</button>
                                            <button className="btn btn-secondary" type="button" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowPasswordForm(false)}>Cancel</button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        )}

                        {activeTab === 'Healing Progress' && (
                            <div>
                                {woundCases.length === 0 ? (
                                    <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                                        <Activity size={28} color="var(--color-text-tertiary)" style={{ marginBottom: '10px' }} />
                                        <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>No wound cases have been recorded for you yet.</p>
                                    </div>
                                ) : (
                                    <>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', padding: '8px 14px' }}>
                                                <Activity size={17} color="var(--color-primary)" />
                                                <label style={{ fontSize: '13px', fontWeight: 600 }}>Wound Case:</label>
                                                <select
                                                    className="input"
                                                    style={{ border: 'none', width: 'auto', padding: '2px 4px', fontWeight: 600, color: 'var(--color-primary-dark)' }}
                                                    value={selectedWoundCaseId || ''}
                                                    onChange={(e) => setSelectedWoundCaseId(Number(e.target.value))}
                                                >
                                                    {woundCases.map((c) => (
                                                        <option key={c.id} value={c.id}>{formatWoundId(c)} &middot; {c.woundLocation}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            {selectedWoundCase && (
                                                <span
                                                    className="badge"
                                                    style={{
                                                        background: woundStatusColors(selectedWoundCase.status).bg,
                                                        color: woundStatusColors(selectedWoundCase.status).text,
                                                    }}
                                                >
                                            {selectedWoundCase.status}
                                        </span>
                                            )}
                                        </div>

                                        {progressLoading ? (
                                            <div className="card" style={{ textAlign: 'center', padding: '2rem' }}><Loader /></div>
                                        ) : chartData.length === 0 ? (
                                            <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                                                <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>No assessments recorded yet for this wound case.</p>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                                                    <div className="stat-card">
                                                        <div className="stat-value">{initialArea} cm&sup2;</div>
                                                        <div className="stat-label">Baseline Area</div>
                                                    </div>
                                                    <div className="stat-card">
                                                        <div className="stat-value">{currentArea} cm&sup2;</div>
                                                        <div className="stat-label">Current Area</div>
                                                    </div>
                                                    <div className="stat-card">
                                                        <div className="stat-value" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: areaReduction > 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                                                            {areaReduction > 0 ? <TrendingDown size={20} /> : <TrendingUp size={20} />}
                                                            {areaReduction}%
                                                        </div>
                                                        <div className="stat-label">Area Reduction Since Baseline</div>
                                                    </div>
                                                </div>

                                                <div className="card">
                                                    <h3 style={{ marginBottom: '4px' }}>Wound Surface Area Over Time</h3>
                                                    <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
                                                        Tracked by your clinical team at each assessment visit. A downward trend means your wound is healing.
                                                    </p>
                                                    <div style={{ height: '280px' }}>
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                                                                <defs>
                                                                    <linearGradient id="patientColorArea" x1="0" y1="0" x2="0" y2="1">
                                                                        <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.7} />
                                                                        <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.05} />
                                                                    </linearGradient>
                                                                </defs>
                                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                                                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                                                                <YAxis stroke="#64748b" fontSize={12} />
                                                                <Tooltip formatter={(value) => [`${value} cm²`, 'Area']} />
                                                                <Area type="monotone" dataKey="area" name="Area (cm²)" stroke="var(--color-primary)" strokeWidth={2.5} fillOpacity={1} fill="url(#patientColorArea)" />
                                                            </AreaChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </>
                                )}
                            </div>
                        )}

                        {activeTab === 'Appointments' && (
                            <div>
                                {appointments.length === 0 ? (
                                    <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                                        <CalendarClock size={28} color="var(--color-text-tertiary)" style={{ marginBottom: '10px' }} />
                                        <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>No appointments found.</p>
                                    </div>
                                ) : (
                                    <div className="card">
                                        {appointments.map((a) => (
                                            <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '12px 0', borderBottom: '1px solid var(--color-border)', gap: '12px', flexWrap: 'wrap' }}>
                                                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                                                    <div style={{
                                                        width: 40, height: 40, borderRadius: 'var(--radius-sm)', background: 'var(--color-primary-light)',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                                    }}>
                                                        <Stethoscope size={18} color="var(--color-primary)" />
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{a.reason}</div>
                                                        <div style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '10px', marginTop: '3px', flexWrap: 'wrap' }}>
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                        <CalendarClock size={13} /> {formatDate(a.appointmentDate)}
                                                    </span>
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                        <Clock size={13} /> {formatTime(a.appointmentTime)}
                                                    </span>
                                                            <span>{a.appointmentType?.replace('_', ' ')}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <Badge text={a.status.replace('_', ' ')} type={appointmentBadgeType(a.status)} />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'Medical History' && (
                            <div className="card">
                                {!history && <p style={{ color: 'var(--color-text-secondary)' }}>No medical history recorded yet.</p>}
                                {history && (
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 24px' }}>
                                        <div>
                                            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Blood Type</span>
                                            <p style={{ margin: '2px 0 0 0', fontSize: '13.5px' }}>{history.bloodType || '-'}</p>
                                        </div>
                                        <div>
                                            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Chronic Conditions</span>
                                            <p style={{ margin: '2px 0 0 0', fontSize: '13.5px' }}>{history.chronicDiseases || '-'}</p>
                                        </div>
                                        <div>
                                            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Allergies</span>
                                            <p style={{ margin: '2px 0 0 0', fontSize: '13.5px' }}>{history.allergies || '-'}</p>
                                        </div>
                                        <div>
                                            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Current Medications</span>
                                            <p style={{ margin: '2px 0 0 0', fontSize: '13.5px' }}>{history.currentMedications || '-'}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'Consent' && (
                            <div className="card">
                                {consents.length === 0 && <p style={{ color: 'var(--color-text-secondary)' }}>No consent records found.</p>}
                                {consents.map((c) => (
                                    <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <ShieldCheck size={16} color="var(--color-text-tertiary)" />
                                            <div>
                                                <div style={{ fontSize: '13px' }}>{c.consentType}</div>
                                                <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                                                    Signed {new Date(c.signedAt).toLocaleDateString()}
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <Badge text={c.status} type={c.status === 'ACTIVE' ? 'success' : 'danger'} />
                                            {c.status === 'ACTIVE' && (
                                                <button className="btn btn-secondary" onClick={() => handlePatientWithdraw(c.id)}>Withdraw</button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {activeTab === 'Follow-ups' && (
                            <div className="card">
                                {followUps.length === 0 && <p style={{ color: 'var(--color-text-secondary)' }}>No follow-ups scheduled.</p>}
                                {followUps.map((f) => {
                                    const days = daysUntil(f.dueDate);
                                    const isActive = f.status !== 'COMPLETED' && f.status !== 'MISSED';
                                    return (
                                        <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '10px 0', borderBottom: '1px solid var(--color-border)', gap: '10px', flexWrap: 'wrap' }}>
                                            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                                                <FileText size={16} color="var(--color-text-tertiary)" style={{ marginTop: '2px', flexShrink: 0 }} />
                                                <div>
                                                    <div style={{ fontSize: '13px' }}>{f.reason}</div>
                                                    <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                                                        Due: {formatDate(f.dueDate)}
                                                        {isActive && days !== null && (
                                                            <span style={{ marginLeft: '6px', color: days < 0 ? 'var(--color-danger)' : days <= 7 ? 'var(--color-warning)' : 'var(--color-text-secondary)' }}>
                                                        {days < 0 ? `(${Math.abs(days)}d overdue)` : days === 0 ? '(today)' : `(in ${days}d)`}
                                                    </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <Badge text={f.status} type={badgeType(f.status)} />
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Notifications panel (right side; wraps below the content on narrow screens) */}
                    <aside style={{ flex: '1 1 300px', maxWidth: '380px', position: 'sticky', top: '16px' }}>
                        {/* Today's clinic queue (only when the patient has checked in today) */}
                        {todaysToken && (
                            <div style={{
                                background: 'var(--color-primary-light)', border: '1px solid var(--color-border)',
                                borderRadius: 'var(--radius-md)', padding: '20px', textAlign: 'center', marginBottom: '24px',
                            }}>
                                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                    Today&rsquo;s Queue Token
                                </div>
                                <div style={{ fontSize: '34px', fontWeight: 800, color: 'var(--color-primary)', lineHeight: 1, margin: '10px 0 4px' }}>
                                    {todaysToken.queueToken}
                                </div>
                                <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                                    Status: {todaysToken.status.replace('_', ' ')}
                                </div>
                            </div>
                        )}

                        <div className="card" style={{ padding: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Bell size={16} color="var(--color-primary)" />
                                    <span style={{ fontWeight: 700, fontSize: '14px' }}>Notifications</span>
                                    {notifications.some((n) => !n.readStatus) && (
                                        <span style={{
                                            background: 'var(--color-danger)', color: 'white', borderRadius: '999px',
                                            fontSize: '11px', fontWeight: 700, padding: '1px 7px',
                                        }}>
                                        {notifications.filter((n) => !n.readStatus).length}
                                    </span>
                                    )}
                                </div>
                                {notifications.some((n) => !n.readStatus) && (
                                    <button
                                        type="button"
                                        onClick={markAllNotificationsRead}
                                        style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: '12px', cursor: 'pointer', padding: 0 }}
                                    >
                                        Mark all read
                                    </button>
                                )}
                            </div>

                            {notificationsLoading && notifications.length === 0 ? (
                                <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: 0 }}>Loading...</p>
                            ) : notifications.length === 0 ? (
                                <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: 0 }}>No notifications yet.</p>
                            ) : (
                                <div style={{ maxHeight: '520px', overflowY: 'auto' }}>
                                    {notifications.map((n) => (
                                        <div
                                            key={n.id}
                                            onClick={() => !n.readStatus && markNotificationRead(n.id)}
                                            style={{
                                                padding: '10px 0', borderBottom: '1px solid var(--color-border)',
                                                cursor: n.readStatus ? 'default' : 'pointer',
                                                opacity: n.readStatus ? 0.65 : 1,
                                            }}
                                        >
                                            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                                                {!n.readStatus && (
                                                    <span style={{
                                                        width: 8, height: 8, borderRadius: '50%', background: 'var(--color-primary)',
                                                        flexShrink: 0, marginTop: '5px',
                                                    }} />
                                                )}
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-tertiary)', letterSpacing: '0.03em' }}>
                                                        {String(n.type || '').replace(/_/g, ' ')}
                                                    </div>
                                                    <div style={{ fontSize: '13px', color: 'var(--color-text-primary)', wordBreak: 'break-word' }}>{n.message}</div>
                                                    <div style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                                                        {n.createdAt ? new Date(n.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}

export default PatientPortalHome;