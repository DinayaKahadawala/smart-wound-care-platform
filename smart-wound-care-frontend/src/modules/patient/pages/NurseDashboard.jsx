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

function NurseDashboard() {
    const navigate = useNavigate();
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username') || 'Nurse';

    const [metrics, setMetrics] = useState({
        totalPatients: 0,
        activeWounds: 0,
        awaitingCare: 0,
        pendingValidation: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchMetrics();
        const interval = setInterval(() => fetchMetrics(true), 10000);
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Same data sources as the doctor dashboard (wound cases, patients and the
    // assessments of each active case). The nurse's own work queue is the set
    // of assessments the doctor has created that are still AWAITING_CARE.
    const fetchMetrics = async (isBackground = false) => {
        try {
            const headers = { Authorization: `Bearer ${token}` };
            const [casesRes, patientsRes] = await Promise.allSettled([
                axios.get(`http://localhost:8080/api/wound-cases?t=${new Date().getTime()}`, { headers }),
                axios.get(`http://localhost:8080/api/patients?t=${new Date().getTime()}`, { headers }),
            ]);

            const fetchedCases = casesRes.status === 'fulfilled' ? (casesRes.value.data || []) : [];
            const fetchedPatients = patientsRes.status === 'fulfilled' ? (patientsRes.value.data.data || []) : [];

            const activeStatuses = ['New', 'Under Assessment', 'Under Treatment', 'Follow-up Required', 'Healing', 'ACTIVE'];
            const activeOnly = fetchedCases.filter((c) => activeStatuses.includes(c.status));

            const assessmentResults = await Promise.all(
                activeOnly.map((c) =>
                    axios.get(`http://localhost:8080/api/assessments/wound/${c.id}?t=${new Date().getTime()}`, { headers }).catch(() => ({ data: [] }))
                )
            );

            let awaitingCare = 0;
            let pendingValidation = 0;
            assessmentResults.forEach((r) => {
                (r.data || []).forEach((a) => {
                    if (a.validationStatus === 'AWAITING_CARE') awaitingCare += 1;
                    else if (a.validationStatus === 'PENDING_VALIDATION') pendingValidation += 1;
                });
            });

            setMetrics({
                totalPatients: fetchedPatients.length,
                activeWounds: activeOnly.length,
                awaitingCare,
                pendingValidation,
            });
        } catch (err) {
            console.error('Error fetching nurse dashboard metrics:', err);
        } finally {
            if (!isBackground) setLoading(false);
        }
    };

    if (loading) {
        return (
            <Layout pageTitle="Dashboard" role="nurse">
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
        <Layout pageTitle="Dashboard" role="nurse">
            <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 2rem 2rem' }}>
                {/* Hero */}
                <div style={{ marginBottom: '2rem' }}>
                    <h1 className="page-title" style={{ margin: 0 }}>Welcome back, {username}</h1>
                    <p className="page-description" style={{ margin: '0.5rem 0 0 0' }}>
                        Overview of your wound care tasks and today&rsquo;s clinical priorities.
                    </p>
                </div>

                {/* Metrics */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 'var(--spacing-md)', marginBottom: '2.5rem' }}>
                    <MetricCell label="Awaiting Nurse Care" value={metrics.awaitingCare} sub="Ordered by the doctor" alert={metrics.awaitingCare > 0} onClick={() => navigate('/clinical?filter=Active%20Wounds')} />
                    <MetricCell label="Pending Validation" value={metrics.pendingValidation} sub="Waiting for the doctor" onClick={() => navigate('/clinical?filter=Active%20Wounds')} />
                    <MetricCell label="Active Wounds" value={metrics.activeWounds} sub="Open wound cases" onClick={() => navigate('/clinical?filter=Active%20Wounds')} />
                    <MetricCell label="Total Patients" value={metrics.totalPatients} sub="Active records" onClick={() => navigate('/nurse/patients')} />
                </div>

                {/* Nursing actions */}
                <div>
                    <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', marginBottom: '1rem' }}>Nursing Actions</h2>
                    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xs)', overflow: 'hidden' }}>
                        <ActionRow
                            to="/clinical?filter=Active%20Wounds"
                            title="Perform Nurse Care"
                            description="Open a wound case and complete the dressing the doctor has ordered"
                            tag={metrics.awaitingCare > 0 ? `${metrics.awaitingCare} awaiting` : null}
                            tagType="danger"
                        />
                        <ActionRow
                            to="/images"
                            title="Wound Images"
                            description="Upload, replace and review wound photos for a case"
                        />
                        <ActionRow
                            to="/treatments"
                            title="Treatment Notes"
                            description="Record and review treatment notes for an assessment"
                        />
                        <ActionRow
                            to="/nurse/consent-forms"
                            title="Consent Forms"
                            description="View and manage patient consent forms"
                        />
                        <ActionRow
                            to="/nurse/patients"
                            title="Patient Search"
                            description="Find a patient to manage their consent records."
                        />
                        <ActionRow
                            to="/history"
                            title="Patient History"
                            description="Review a patient's wound history and past assessments"
                            last
                        />
                    </div>
                </div>
            </div>
        </Layout>
    );
}

export default NurseDashboard;