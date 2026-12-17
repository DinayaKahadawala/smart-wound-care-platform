import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Badge from '../../../common/components/Badge';
import Avatar from '../../../common/components/Avatar';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { getFollowUpById, markFollowUpCompleted, markFollowUpMissed } from '../api/patientApi';

const badgeType = (status) => {
    if (status === 'COMPLETED') return 'success';
    if (status === 'MISSED') return 'danger';
    if (status === 'SCHEDULED') return 'info';
    return 'warning';
};

const LABEL = {
    fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', letterSpacing: '0.04em',
    textTransform: 'uppercase', color: 'var(--color-text-tertiary)', marginBottom: '4px',
};
const VALUE = { fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)', fontWeight: 'var(--font-weight-medium)' };

const Field = ({ label, children }) => (
    <div>
        <div style={LABEL}>{label}</div>
        <div style={VALUE}>{children}</div>
    </div>
);

function FollowUpDetail({ role = 'receptionist' }) {
    const { followUpId } = useParams();
    const navigate = useNavigate();
    const [followUp, setFollowUp] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        fetchDetail();
    }, [followUpId]);

    const fetchDetail = async () => {
        setLoading(true);
        try {
            const res = await getFollowUpById(followUpId);
            setFollowUp(res.data.data);
        } catch (err) {
            setError('Failed to load follow-up');
        } finally {
            setLoading(false);
        }
    };

    // Hands off to EP03's real appointment booking screen instead of
    // faking a schedule locally. EP03 will call back to
    // PATCH /api/follow-ups/{id}/schedule with the real appointment ID
    // once the receptionist actually books it.
    const handleGoToScheduling = () => {
        const params = new URLSearchParams({
            followUpId: followUp.id,
            patientId: followUp.patientId,
            doctorId: followUp.doctorId || '',
            appointmentType: 'FOLLOW_UP',
            recommendedDate: followUp.dueDate || '',
        });
        navigate(`/receptionist/appointments?${params.toString()}`);
    };

    const handleMarkCompleted = async () => {
        if (!window.confirm('Mark this follow-up as completed?')) return;
        try {
            await markFollowUpCompleted(followUpId);
            setSuccess('Follow-up marked as completed.');
            fetchDetail();
        } catch (err) {
            setError('Failed to update status');
        }
    };

    // AAM-09: ask for an optional reason so Epic 4's care-continuity gap
    // analysis has something real to report on instead of every missed
    // follow-up showing up unexplained. Cancelling the confirm still
    // aborts the whole action; leaving the reason blank is fine too.
    const handleMarkMissed = async () => {
        if (!window.confirm('Mark this follow-up as missed? This indicates the patient did not attend.')) return;
        const reason = window.prompt('Optional: why was this follow-up missed? (leave blank if unknown)', '');
        try {
            await markFollowUpMissed(followUpId, reason ? reason.trim() : null);
            setSuccess('Follow-up marked as missed.');
            fetchDetail();
        } catch (err) {
            setError('Failed to update status');
        }
    };

    if (loading) return <Layout pageTitle="Follow-Up Detail" role={role}><Loader /></Layout>;
    if (!followUp) return <Layout pageTitle="Follow-Up Detail" role={role}><ErrorMessage message={error || 'Follow-up not found'} /></Layout>;

    const patientName = followUp.patientName || followUp.patientId;
    const isOverdue = followUp.status === 'PENDING' && followUp.dueDate
        && new Date(followUp.dueDate) < new Date(new Date().toDateString());

    return (
        <Layout pageTitle="Follow-Up Detail" role={role}>
            <Link
                to="/receptionist/follow-ups"
                className="btn btn-secondary btn-sm"
                style={{ marginBottom: '16px', backgroundColor: '#E1EDFB', borderColor: '#9CC0EA', color: 'var(--color-primary-dark)' }}
            >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5" />
                    <path d="M12 19l-7-7 7-7" />
                </svg>
                Back to Follow-Ups
            </Link>

            <div className="card" style={{ maxWidth: '820px', padding: 0, overflow: 'hidden' }}>
                {/* Header: patient + status */}
                <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap',
                    padding: 'var(--spacing-lg)', borderBottom: '1px solid var(--color-border)',
                    backgroundImage: 'linear-gradient(90deg, #FFFFFF 0%, #F4F8FD 100%)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <Avatar name={String(patientName)} size={48} />
                        <div>
                            <div style={LABEL}>Patient</div>
                            <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-text-primary)', lineHeight: 1.2 }}>
                                {patientName}
                            </div>
                            {followUp.patientName && (
                                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>#{followUp.patientId}</div>
                            )}
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {isOverdue && (
                            <span style={{ padding: '4px 10px', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid #FECACA' }}>
                                Overdue
                            </span>
                        )}
                        <Badge text={followUp.status} type={badgeType(followUp.status)} />
                    </div>
                </div>

                <div style={{ padding: 'var(--spacing-lg)' }}>
                    <ErrorMessage message={error} />
                    {success && (
                        <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'var(--color-success-bg)', color: 'var(--color-success)', border: '1px solid #BBF7D0', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
                            {success}
                        </div>
                    )}

                    {/* Key details */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px 24px', marginBottom: '20px' }}>
                        <Field label="Doctor">{followUp.createdBy || '-'}</Field>
                        <Field label="Recommended Date">{followUp.dueDate || '-'}</Field>
                        <Field label="Follow-Up Reason">{followUp.reason || '-'}</Field>
                    </div>

                    {/* Doctor's notes */}
                    <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)', borderLeft: '3px solid var(--color-primary)', marginBottom: '20px' }}>
                        <div style={LABEL}>Doctor's Notes</div>
                        <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)', lineHeight: 1.5 }}>{followUp.notes || '-'}</div>
                    </div>

                    {followUp.status === 'MISSED' && followUp.missedReason && (
                        <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--color-danger-bg)', borderLeft: '3px solid var(--color-danger)', marginBottom: '20px' }}>
                            <div style={{ ...LABEL, color: 'var(--color-danger)' }}>Reason Missed</div>
                            <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)' }}>{followUp.missedReason}</div>
                        </div>
                    )}

                    {followUp.status !== 'PENDING' && followUp.appointmentId && (
                        <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--color-info-bg)', borderLeft: '3px solid var(--color-info)', marginBottom: '20px' }}>
                            <div style={{ ...LABEL, color: 'var(--color-info)' }}>Appointment</div>
                            <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)' }}>
                                {followUp.appointmentDate} at {followUp.appointmentTime}
                                <span style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}> &nbsp;(Ref: {followUp.appointmentId})</span>
                            </div>
                        </div>
                    )}

                    {/* Actions */}
                    {followUp.status === 'PENDING' && (
                        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
                            <button className="btn btn-primary" onClick={handleGoToScheduling}>
                                Schedule Appointment
                            </button>
                        </div>
                    )}

                    {followUp.status === 'SCHEDULED' && (
                        <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
                            <button className="btn btn-primary" onClick={handleMarkCompleted}>Mark Completed</button>
                            <button className="btn btn-secondary" onClick={handleMarkMissed}>Mark Missed</button>
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
}

export default FollowUpDetail;