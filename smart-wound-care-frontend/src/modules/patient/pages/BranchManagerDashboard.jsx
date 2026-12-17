import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import axiosInstance from '../../../common/api/axiosInstance';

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

// Responses are either a bare list or { data: [...] } depending on the endpoint.
const toList = (res) => {
    const body = res && res.data;
    if (Array.isArray(body)) return body;
    if (body && Array.isArray(body.data)) return body.data;
    return [];
};

function BranchManagerDashboard() {
    const navigate = useNavigate();
    const username = localStorage.getItem('username') || 'Branch Manager';

    const [m, setM] = useState({ pendingApprovals: 0, unpaidInvoices: 0, totalPatients: 0, missedFollowUps: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        load();
        const interval = setInterval(load, 15000);
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Each source is fetched independently: if one fails its number simply
    // stays at 0 and the rest of the dashboard still works.
    const load = async () => {
        const [apprRes, invRes, patRes, fuRes] = await Promise.allSettled([
            axiosInstance.get('/billing/approvals', { params: { status: 'PENDING' } }),
            axiosInstance.get('/billing/invoices'),
            axiosInstance.get('/patients'),
            axiosInstance.get('/follow-ups/all'),
        ]);
        const appr = apprRes.status === 'fulfilled' ? toList(apprRes.value) : [];
        const invs = invRes.status === 'fulfilled' ? toList(invRes.value) : [];
        const pats = patRes.status === 'fulfilled' ? toList(patRes.value) : [];
        const fus = fuRes.status === 'fulfilled' ? toList(fuRes.value) : [];
        setM({
            pendingApprovals: appr.length,
            unpaidInvoices: invs.filter((i) => i.status === 'ISSUED' || i.status === 'PARTIALLY_PAID').length,
            totalPatients: pats.length,
            missedFollowUps: fus.filter((f) => f.status === 'MISSED').length,
        });
        setLoading(false);
    };

    const v = (n) => (loading ? '\u2013' : n);

    return (
        <Layout pageTitle="Dashboard" role="branchmanager">
            <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 2rem 2rem' }}>
                <div style={{ marginBottom: '2rem' }}>
                    <h1 className="page-title" style={{ margin: 0 }}>Welcome back, {username}</h1>
                    <p className="page-description" style={{ margin: '0.5rem 0 0 0' }}>
                        Overview of approvals, billing and clinic activity.
                    </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 'var(--spacing-md)', marginBottom: '2.5rem' }}>
                    <MetricCell label="Pending Approvals" value={v(m.pendingApprovals)} sub="Refunds, edits and cancellations" alert={m.pendingApprovals > 0} onClick={() => navigate('/branchmanager/billing')} />
                    <MetricCell label="Unpaid Invoices" value={v(m.unpaidInvoices)} sub="Issued or part-paid" onClick={() => navigate('/branchmanager/billing')} />
                    <MetricCell label="Total Patients" value={v(m.totalPatients)} sub="Active records" onClick={() => navigate('/branchmanager/patients')} />
                    <MetricCell label="Missed Follow-ups" value={v(m.missedFollowUps)} sub="Patients who did not attend" onClick={() => navigate('/branchmanager/analytics')} />
                </div>

                <div>
                    <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', marginBottom: '1rem' }}>Quick Actions</h2>
                    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xs)', overflow: 'hidden' }}>
                        <ActionRow
                            to="/branchmanager/billing"
                            title="Billing &amp; Invoices"
                            description="Review invoices, record payments, process refunds and audit logs."
                            tag={!loading && m.pendingApprovals > 0 ? `${m.pendingApprovals} pending approval${m.pendingApprovals === 1 ? '' : 's'}` : null}
                            tagType="danger"
                        />
                        <ActionRow
                            to="/branchmanager/patients"
                            title="Patient Records"
                            description="Archive inactive patient records or reactivate archived ones."
                        />
                        <ActionRow
                            to="/branchmanager/reports"
                            title="Reports"
                            description="Patient, revenue and treatment reports, with CSV export."
                        />
                        <ActionRow
                            to="/branchmanager/analytics"
                            title="Analytics"
                            description="Clinic-wide metrics: patients, revenue, doctor workload, follow-up care continuity."
                            last
                        />
                    </div>
                </div>
            </div>
        </Layout>
    );
}

export default BranchManagerDashboard;