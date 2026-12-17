import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity } from 'lucide-react';
import axios from 'axios';
import Layout from '../../../common/components/Layout';

// Metric cells. Clicking one takes the doctor straight to the matching
// filtered list on the Wound Care page (via ?filter=), which is where the
// actual patient table + filters live. All sizes, colours and radii come
// from the app's theme variables (variables.css) so this page matches the rest.
const MetricCell = ({ label, value, sub, alert, onClick }) => (
    <div
        onClick={onClick}
        style={{
            background: alert ? 'var(--color-danger-bg)' : 'var(--color-surface)',
            border: `1px solid ${alert ? '#fecaca' : 'var(--color-border)'}`,
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--spacing-md) var(--spacing-lg)',
            boxShadow: 'var(--shadow-xs)',
            cursor: 'pointer',
            transition: 'var(--transition)',
        }}
        onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = alert ? 'var(--color-danger)' : 'var(--color-primary)';
            e.currentTarget.style.boxShadow = 'var(--shadow-md)';
        }}
        onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = alert ? '#fecaca' : 'var(--color-border)';
            e.currentTarget.style.boxShadow = 'var(--shadow-xs)';
        }}
    >
        <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', color: alert ? 'var(--color-danger)' : 'var(--color-text-secondary)' }}>
            {label}
        </div>
        <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', lineHeight: 1.1, marginTop: '6px', color: alert ? 'var(--color-danger)' : 'var(--color-text-primary)' }}>
            {value}
        </div>
        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: '6px' }}>{sub}</div>
    </div>
);

const tagStyles = {
    danger: { background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid #FECACA' },
    warning: { background: 'var(--color-warning-bg)', color: 'var(--color-warning)', border: '1px solid #FDE68A' },
};

// Same square icon button on every row (replaces the loose "→" character)
const RowArrow = () => (
    <span
        className="row-arrow"
        style={{
            width: 'var(--control-height-sm, 32px)', height: 'var(--control-height-sm, 32px)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
            background: 'var(--color-surface)', color: 'var(--color-primary)',
            transition: 'var(--transition)',
        }}
    >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
        </svg>
    </span>
);

const ActionRow = ({ to, title, description, tag, tagType, last }) => (
    <Link
        to={to}
        style={{
            padding: 'var(--spacing-md) var(--spacing-lg)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 'var(--spacing-md)',
            borderBottom: last ? 'none' : '1px solid var(--color-border)',
            textDecoration: 'none',
            color: 'inherit',
            transition: 'var(--transition)',
        }}
        onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--color-bg)';
            const a = e.currentTarget.querySelector('.row-arrow');
            if (a) { a.style.background = 'var(--color-primary)'; a.style.color = '#FFFFFF'; a.style.borderColor = 'var(--color-primary)'; }
        }}
        onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            const a = e.currentTarget.querySelector('.row-arrow');
            if (a) { a.style.background = 'var(--color-surface)'; a.style.color = 'var(--color-primary)'; a.style.borderColor = 'var(--color-border)'; }
        }}
    >
        <div>
            <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', margin: 0 }}>{title}</h3>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', margin: '2px 0 0 0' }}>{description}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', flexShrink: 0 }}>
            {tag && (
                <span style={{ padding: '4px 10px', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', whiteSpace: 'nowrap', ...tagStyles[tagType] }}>{tag}</span>
            )}
            <RowArrow />
        </div>
    </Link>
);

function DoctorDashboard() {
    const navigate = useNavigate();
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username') || 'Doctor';

    const [metrics, setMetrics] = useState({
        totalPatients: 0,
        totalWounds: 0,
        activeWounds: 0,
        todaysAssessments: 0,
        followUpsDue: 0,
        healing: 0,
        needsReview: 0,
        completedCases: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchMetrics();
        const interval = setInterval(() => fetchMetrics(true), 6000);
        return () => clearInterval(interval);
    }, []);

    const fetchMetrics = async (isBackground = false) => {
        try {
            const [casesRes, patientsRes] = await Promise.allSettled([
                axios.get(`http://localhost:8080/api/wound-cases?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`http://localhost:8080/api/patients?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } })
            ]);

            if (casesRes.status === 'fulfilled' && patientsRes.status === 'fulfilled') {
                const fetchedCases = casesRes.value.data;
                const fetchedPatients = patientsRes.value.data.data;

                const activeStatuses = ['New', 'Under Assessment', 'Under Treatment', 'Follow-up Required', 'Healing', 'ACTIVE'];
                const activeOnly = fetchedCases.filter(c => activeStatuses.includes(c.status));

                const assessmentPromises = activeOnly.map(c =>
                    axios.get(`http://localhost:8080/api/assessments/wound/${c.id}?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] }))
                );
                const assessmentResults = await Promise.all(assessmentPromises);

                let todaysCount = 0;
                let reviewCount = 0;
                const todayStr = new Date().toISOString().split('T')[0];

                activeOnly.forEach((c, index) => {
                    const caseAssessments = assessmentResults[index].data || [];

                    if (caseAssessments.some(a => a.assessmentDate && a.assessmentDate.startsWith(todayStr))) {
                        todaysCount += 1;
                    }

                    if (caseAssessments.length > 0) {
                        const latest = caseAssessments[caseAssessments.length - 1];
                        let requiresReview = false;

                        if (latest.validationStatus === 'PENDING') requiresReview = true;

                        const indicators = latest.infectionIndicators || '';
                        const exudateType = latest.exudateType || '';
                        if (
                            (indicators.toLowerCase() !== 'none' && indicators.trim() !== '') ||
                            exudateType.toLowerCase().includes('purulent') ||
                            (latest.painLevel && latest.painLevel >= 8)
                        ) {
                            requiresReview = true;
                        }

                        if (caseAssessments.length >= 2) {
                            const prev = caseAssessments[caseAssessments.length - 2];
                            const prevArea = prev.area != null ? prev.area : (prev.length * prev.width);
                            const latestArea = latest.area != null ? latest.area : (latest.length * latest.width);
                            if (prevArea > 0) {
                                const percentChange = ((latestArea - prevArea) / prevArea) * 100;
                                if (percentChange > -2) requiresReview = true;
                            }
                        }

                        if (requiresReview) reviewCount += 1;
                    }
                });

                setMetrics({
                    totalPatients: fetchedPatients.length,
                    totalWounds: fetchedCases.length,
                    activeWounds: activeOnly.length,
                    todaysAssessments: todaysCount,
                    followUpsDue: fetchedCases.filter(c => c.status === 'Follow-up Required').length,
                    healing: fetchedCases.filter(c => c.status === 'Healing').length,
                    needsReview: reviewCount,
                    completedCases: fetchedCases.filter(c => !activeStatuses.includes(c.status)).length
                });
            }
        } catch (err) {
            console.error('Error fetching dashboard metrics:', err);
        } finally {
            if (!isBackground) setLoading(false);
        }
    };

    // Sends the doctor to the Wound Care page with the matching tab
    // pre-selected, so the tile is a real shortcut, not just a number.
    const goToFilteredList = (filterLabel) => {
        navigate(`/clinical?filter=${encodeURIComponent(filterLabel)}`);
    };

    if (loading) {
        return (
            <Layout pageTitle="Dashboard" role="doctor">
                <div style={{ padding: '2rem', textAlign: 'center', minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                        <Activity className="spinner" size={48} color="var(--color-primary)" />
                        <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.1rem', fontWeight: 500 }}>Loading Dashboard Data...</p>
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout pageTitle="Dashboard" role="doctor">
            <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 2rem 2rem' }}>
                {/* Hero */}
                <div style={{ marginBottom: '2rem' }}>
                    <h1 className="page-title" style={{ margin: 0 }}>Welcome back, {username}</h1>
                    <p className="page-description" style={{ margin: '0.5rem 0 0 0' }}>
                        Overview of active wound cases and today&rsquo;s clinical priorities.
                    </p>
                </div>

                {/* Metrics */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 'var(--spacing-md)', marginBottom: '2.5rem' }}>
                    <MetricCell label="Total Patients" value={metrics.totalPatients} sub="Active records" onClick={() => goToFilteredList('Total Patients')} />
                    <MetricCell label="Active Wounds" value={metrics.activeWounds} sub="Open wound cases" onClick={() => goToFilteredList('Active Wounds')} />
                    <MetricCell label="Needs Doctor Review" value={metrics.needsReview} sub="Requires review" alert={metrics.needsReview > 0} onClick={() => goToFilteredList('Needs Doctor Review')} />
                    <MetricCell label="Follow-ups Due" value={metrics.followUpsDue} sub="Follow-up required" onClick={() => goToFilteredList('Follow-ups Due')} />
                </div>

                {/* Clinical actions */}
                <div>
                    <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', marginBottom: '1rem' }}>Clinical Actions</h2>
                    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xs)', overflow: 'hidden' }}>
                        <ActionRow
                            to={`/clinical?filter=${encodeURIComponent('Needs Doctor Review')}`}
                            title="Review Flagged Cases"
                            description="Cases with high pain levels (8 or above), infection indicators or stalled healing"
                            tag={metrics.needsReview > 0 ? `${metrics.needsReview} pending` : null}
                            tagType="danger"
                        />
                        <ActionRow
                            to="/assessment/new"
                            title="Log New Wound Assessment"
                            description="Record length, width, exudate characteristics, and stage"
                        />
                        <ActionRow
                            to="/doctor/follow-ups"
                            title="Manage Follow-up Schedule"
                            description="Check patient check-ins and schedule upcoming evaluations"
                            tag={metrics.followUpsDue > 0 ? `${metrics.followUpsDue} due` : null}
                            tagType="warning"
                        />
                        <ActionRow
                            to="/doctor/patients"
                            title="Search Patient"
                            description="Find a patient to review medical history and manage follow-ups."
                        />
                        <ActionRow
                            to="/clinical"
                            title="Wound Care"
                            description="Browse and filter all wound cases and assessments."
                            last
                        />
                    </div>
                </div>
            </div>
        </Layout>
    );
}

export default DoctorDashboard;