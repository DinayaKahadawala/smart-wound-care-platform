import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Stethoscope, FileClock, Check, ClipboardList, ShieldCheck } from 'lucide-react';
import ImageGallery from '../components/ImageGallery';
import Layout from '../../../common/components/Layout';

// Doctor -> Nurse -> Doctor workflow status badges for the assessment list.
const WORKFLOW_STATUS = {
    AWAITING_CARE: { label: 'Awaiting Nurse Care', bg: '#fef9c3', text: '#a16207', border: '#fef08a' },
    PENDING_VALIDATION: { label: 'Pending Doctor Validation', bg: '#f3e8ff', text: '#7e22ce', border: '#e9d5ff' },
    VALIDATED: { label: 'Validated', bg: '#dcfce7', text: '#15803d', border: '#bbf7d0' },
    REJECTED_REVISION: { label: 'Rejected — Revision Needed', bg: '#fee2e2', text: '#b91c1c', border: '#fecaca' },
};

// Split out of PatientCases.jsx: this is the "Clinical Management" detail
// view for ONE wound case (status, quick actions, wound images). It used
// to be stacked inline at the bottom of the Wound Case Management page;
// now it's its own page, opened by the "View" button in that page's table.
const STATUS_OPTIONS = ['New', 'Under Assessment', 'Under Treatment', 'Follow-up Required', 'Healing', 'Healed', 'Archived'];

function getStatusColor(status) {
    const s = status ? status.toLowerCase() : '';
    if (s === 'new' || s === 'active') return { bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd' };
    if (s === 'under assessment') return { bg: '#f3e8ff', text: '#7e22ce', border: '#e9d5ff' };
    if (s === 'under treatment') return { bg: '#ffedd5', text: '#c2410c', border: '#fed7aa' };
    if (s === 'follow-up required') return { bg: '#fef9c3', text: '#a16207', border: '#fef08a' };
    if (s === 'healing') return { bg: '#ccfbf1', text: '#0f766e', border: '#99f6e4' };
    if (s === 'healed') return { bg: '#dcfce7', text: '#15803d', border: '#bbf7d0' };
    return { bg: '#f1f5f9', text: '#475569', border: '#e2e8f0' };
}

function formatWoundId(c) {
    if (!c) return '';
    return c.woundId && /^W-\d+$/i.test(c.woundId.trim()) ? c.woundId.trim().toUpperCase() : `W-${String(c.id).padStart(3, '0')}`;
}

export default function WoundCaseDetail() {
    const role = (localStorage.getItem('role') || 'doctor').toLowerCase();
    const isDoctor = role === 'doctor';
    const isNurse = role === 'nurse';
    const { caseId } = useParams();
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    const [selectedCase, setSelectedCase] = useState(null);
    const [patient, setPatient] = useState(null);
    const [assessments, setAssessments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [toastMessage, setToastMessage] = useState(null);

    useEffect(() => {
        fetchCase();
        fetchAssessments();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [caseId]);

    const fetchCase = async () => {
        setLoading(true);
        setNotFound(false);
        try {
            const res = await axios.get(`http://localhost:8080/api/wound-cases/${caseId}?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
            setSelectedCase(res.data);
            if (res.data?.patientId) {
                try {
                    const patRes = await axios.get(`http://localhost:8080/api/patients/${res.data.patientId}?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
                    setPatient(patRes.data?.data || patRes.data);
                } catch (patErr) {
                    console.error('Error fetching patient for wound case:', patErr);
                }
            }
        } catch (err) {
            console.error('Error fetching wound case:', err);
            setNotFound(true);
        } finally {
            setLoading(false);
        }
    };

    const fetchAssessments = async () => {
        try {
            const res = await axios.get(`http://localhost:8080/api/assessments/wound/${caseId}`, { headers: { Authorization: `Bearer ${token}` } });
            setAssessments(res.data || []);
        } catch (err) {
            console.error('Error fetching assessments for wound case:', err);
        }
    };

    const handleUpdateCaseStatus = async (newStatus) => {
        if (!selectedCase) return;
        try {
            const res = await axios.put(`http://localhost:8080/api/wound-cases/${selectedCase.id}`, {
                patientId: selectedCase.patientId,
                woundId: selectedCase.woundId,
                woundLocation: selectedCase.woundLocation,
                woundType: selectedCase.woundType,
                status: newStatus
            }, { headers: { Authorization: `Bearer ${token}` } });
            setSelectedCase(res.data);
            setToastMessage(`Wound Case ${res.data.woundId} updated to "${newStatus}" in the database!`);
            setTimeout(() => setToastMessage(null), 3500);
        } catch (err) {
            console.error('Failed to update case:', err);
            alert('Failed to update case in database: ' + (err.response?.data?.message || err.message));
        }
    };

    if (loading) {
        return (
            <Layout pageTitle="Wound Case Details" role={role}>
                <p style={{ color: 'var(--color-text-secondary)' }}>Loading wound case...</p>
            </Layout>
        );
    }

    if (notFound || !selectedCase) {
        return (
            <Layout pageTitle="Wound Case Details" role={role}>
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.125rem' }}>This wound case could not be found.</p>
                    <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/patients')}>
                        <ArrowLeft size={16} /> Back to Wound Case Management
                    </button>
                </div>
            </Layout>
        );
    }

    const colors = getStatusColor(selectedCase.status);

    return (
        <Layout pageTitle="Wound Case Details" role={role}>
            <div>
                {toastMessage && (
                    <div style={{
                        position: 'fixed',
                        top: '20px',
                        right: '20px',
                        background: 'var(--color-primary-dark)',
                        color: '#fff',
                        padding: '0.875rem 1.5rem',
                        borderRadius: '8px',
                        boxShadow: 'var(--shadow-lg)',
                        zIndex: 9999,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                    }}>
                        <Check size={20} />
                        {toastMessage}
                    </div>
                )}

                {/* Back link + patient context */}
                <div style={{ marginBottom: '1.5rem' }}>
                    <Link
                        to={`/patients/${selectedCase.patientId}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--color-primary)', fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none', marginBottom: '0.75rem' }}
                    >
                        <ArrowLeft size={14} /> Back to Wound Case Management
                    </Link>
                    <h1 style={{ margin: '0.5rem 0 0.25rem' }}>
                        {patient ? `${patient.patientId} - ${patient.firstName} ${patient.lastName}` : selectedCase.patientId}
                    </h1>
                    <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>Clinical Wound Assessment & Healing Progress Module</p>
                </div>

                {/* Clinical Management header (moved as-is from PatientCases.jsx) */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                        <h2 style={{ margin: 0 }}>
                            Clinical Management: <span style={{ color: 'var(--color-primary-dark)' }}>{formatWoundId(selectedCase)}</span>
                        </h2>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.25rem' }}>
                <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                  {selectedCase.woundLocation} &bull; {selectedCase.woundType}
                </span>

                            <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                padding: '0.2rem 0.5rem',
                                borderRadius: '6px',
                                background: colors.bg,
                                border: `1px solid ${colors.border}`
                            }}>
                                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: colors.text, opacity: 0.8 }}>Status:</span>
                                <select
                                    value={selectedCase.status}
                                    onChange={(e) => handleUpdateCaseStatus(e.target.value)}
                                    style={{
                                        border: 'none',
                                        background: 'transparent',
                                        fontWeight: 700,
                                        fontSize: '0.75rem',
                                        cursor: 'pointer',
                                        color: colors.text,
                                        outline: 'none'
                                    }}
                                    title="Change status to automatically update database"
                                >
                                    {STATUS_OPTIONS.map((s) => (
                                        <option key={s} value={s}>{s}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Quick Action Buttons */}
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        {isDoctor && (
                            <Link to={`/assessment/new?caseId=${selectedCase.id}`} className="btn btn-primary">
                                <Stethoscope size={16} /> New Assessment
                            </Link>
                        )}
                        <Link to={`/treatments/${selectedCase.id}`} className="btn btn-secondary">
                            <FileClock size={16} /> Treatment Notes
                        </Link>
                        <Link to={`/images/${selectedCase.id}`} className="btn btn-secondary">
                            <FileClock size={16} /> Wound Images
                        </Link>
                        <Link to={`/progress/${selectedCase.id}`} className="btn btn-secondary">
                            <FileClock size={16} /> Healing Charts
                        </Link>
                    </div>
                </div>

                {/* Doctor -> Nurse -> Doctor wound-care workflow status */}
                <div className="card" style={{ marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <ClipboardList size={18} color="var(--color-primary)" /> Assessments ({assessments.length})
                    </h2>
                    {assessments.length === 0 ? (
                        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                            No assessments yet. {isDoctor ? 'Use "New Assessment" above to start one.' : 'Waiting for the doctor to record an initial assessment.'}
                        </p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {assessments.map((a) => {
                                const st = WORKFLOW_STATUS[a.validationStatus] || WORKFLOW_STATUS.AWAITING_CARE;
                                return (
                                    <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.85rem 1rem', border: '1px solid var(--color-border)', borderRadius: '8px' }}>
                                        <div>
                                            <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                                                {a.assessmentDate ? new Date(a.assessmentDate).toLocaleString() : 'Assessment'} &mdash; {a.woundLocation || selectedCase.woundLocation}
                                            </div>
                                            <span style={{
                                                display: 'inline-block', marginTop: '0.35rem', fontSize: '0.7rem', fontWeight: 700,
                                                padding: '0.2rem 0.55rem', borderRadius: '6px',
                                                background: st.bg, color: st.text, border: `1px solid ${st.border}`,
                                            }}>{st.label}</span>
                                        </div>
                                        <div>
                                            {isNurse && a.validationStatus === 'AWAITING_CARE' && (
                                                <Link to={`/assessment/${a.id}/nurse-care`} className="btn btn-primary" style={{ fontSize: '0.8125rem', padding: '0.4rem 0.85rem' }}>
                                                    <Stethoscope size={14} /> Complete Nurse Care
                                                </Link>
                                            )}
                                            {isDoctor && a.validationStatus === 'PENDING_VALIDATION' && (
                                                <Link to={`/assessment/${a.id}/validate`} className="btn btn-primary" style={{ fontSize: '0.8125rem', padding: '0.4rem 0.85rem' }}>
                                                    <ShieldCheck size={14} /> Validate
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Wound Images (unchanged) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <ImageGallery woundCaseId={selectedCase.id} />
                </div>
            </div>
        </Layout>
    );
}