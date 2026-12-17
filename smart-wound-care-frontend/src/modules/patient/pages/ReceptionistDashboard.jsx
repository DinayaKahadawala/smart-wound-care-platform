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

function todayStr() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function ReceptionistDashboard() {
    const navigate = useNavigate();
    const username = localStorage.getItem('username') || 'Receptionist';

    const [m, setM] = useState({ todaysAppointments: 0, waiting: 0, followUpsToSchedule: 0, unpaidInvoices: 0 });
    const [loading, setLoading] = useState(true);

    // Generate Reminders (existing feature, unchanged)
    const [reminderDate, setReminderDate] = useState(todayStr());
    const [generating, setGenerating] = useState(false);
    const [reminderResult, setReminderResult] = useState(null);

    const handleGenerateReminders = async () => {
        if (!reminderDate) return;
        setGenerating(true);
        setReminderResult(null);
        try {
            const res = await axiosInstance.post(`/notifications/generate-reminders?date=${reminderDate}`);
            const count = Array.isArray(res.data) ? res.data.length : 0;
            setReminderResult({
                ok: true,
                text: count === 0
                    ? 'No scheduled appointments found for that date, so no reminders were created.'
                    : `Done. ${count} reminder${count === 1 ? '' : 's'} on file for appointments on this date. Patients will see them in their portal.`,
            });
        } catch (err) {
            setReminderResult({ ok: false, text: 'Could not generate reminders. Please try again.' });
        } finally {
            setGenerating(false);
        }
    };

    useEffect(() => {
        load();
        const interval = setInterval(load, 15000);
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Each source is fetched independently: if one fails its number simply
    // stays at 0 and the rest of the dashboard still works.
    const load = async () => {
        const [apptRes, queueRes, fuRes, invRes] = await Promise.allSettled([
            axiosInstance.get('/appointments/today'),
            axiosInstance.get('/queue/waiting'),
            axiosInstance.get('/follow-ups/all'),
            axiosInstance.get('/billing/invoices'),
        ]);
        const appts = apptRes.status === 'fulfilled' ? toList(apptRes.value) : [];
        const queue = queueRes.status === 'fulfilled' ? toList(queueRes.value) : [];
        const fus = fuRes.status === 'fulfilled' ? toList(fuRes.value) : [];
        const invs = invRes.status === 'fulfilled' ? toList(invRes.value) : [];
        setM({
            todaysAppointments: appts.filter((a) => a.status !== 'CANCELLED').length,
            waiting: queue.length,
            followUpsToSchedule: fus.filter((f) => f.status === 'PENDING').length,
            unpaidInvoices: invs.filter((i) => i.status === 'ISSUED' || i.status === 'PARTIALLY_PAID').length,
        });
        setLoading(false);
    };

    const v = (n) => (loading ? '\u2013' : n);

    return (
        <Layout pageTitle="Dashboard" role="receptionist">
            <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 2rem 2rem' }}>
                <div style={{ marginBottom: '2rem' }}>
                    <h1 className="page-title" style={{ margin: 0 }}>Welcome back, {username}</h1>
                    <p className="page-description" style={{ margin: '0.5rem 0 0 0' }}>
                        Overview of today&rsquo;s appointments, queue and billing.
                    </p>
                </div>

                {/* Generate Reminders: first component. Picks a date and sends appointment/follow-up
                    reminders to patients booked then (the endpoint never creates duplicates). */}
                <div className="card" style={{ marginBottom: '2rem' }}>
                    <h3 style={{ fontSize: 'var(--font-size-md)', marginBottom: '6px' }}>Generate Reminders</h3>
                    <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: '12px' }}>
                        Send appointment and follow-up reminders to patients booked on a chosen date. Patients see them in their portal.
                    </p>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <input type="date" className="form-control" style={{ maxWidth: '180px' }} value={reminderDate} onChange={(e) => setReminderDate(e.target.value)} />
                        <button type="button" className="btn btn-primary" onClick={handleGenerateReminders} disabled={generating || !reminderDate}>
                            {generating ? 'Generating...' : 'Generate reminders'}
                        </button>
                    </div>
                    {reminderResult && (
                        <p style={{ marginTop: '10px', marginBottom: 0, fontSize: 'var(--font-size-sm)', color: reminderResult.ok ? 'var(--color-success)' : 'var(--color-danger)' }}>
                            {reminderResult.text}
                        </p>
                    )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 'var(--spacing-md)', marginBottom: '2.5rem' }}>
                    <MetricCell label="Today&rsquo;s Appointments" value={v(m.todaysAppointments)} sub="Booked for today" onClick={() => navigate('/receptionist/appointments')} />
                    <MetricCell label="Waiting Now" value={v(m.waiting)} sub="Checked in, not yet seen" onClick={() => navigate('/receptionist/waiting-queue')} />
                    <MetricCell label="Follow-ups to Schedule" value={v(m.followUpsToSchedule)} sub="Pending follow-ups" onClick={() => navigate('/receptionist/follow-ups')} />
                    <MetricCell label="Unpaid Invoices" value={v(m.unpaidInvoices)} sub="Issued or part-paid" onClick={() => navigate('/receptionist/billing')} />
                </div>

                <div>
                    <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', marginBottom: '1rem' }}>Quick Actions</h2>
                    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xs)', overflow: 'hidden' }}>
                        <ActionRow
                            to="/receptionist/patients/register"
                            title="Register Patient"
                            description="Add a new patient with personal and contact details."
                        />
                        <ActionRow
                            to="/receptionist/billing"
                            title="Billing &amp; Invoices"
                            description="Generate invoices, record payments and request approvals"
                            tag={!loading && m.unpaidInvoices > 0 ? `${m.unpaidInvoices} unpaid` : null}
                            tagType="warning"
                        />
                        <ActionRow
                            to="/receptionist/follow-ups"
                            title="Follow-Ups"
                            description="Schedule pending follow-ups and track missed ones"
                            tag={!loading && m.followUpsToSchedule > 0 ? `${m.followUpsToSchedule} to schedule` : null}
                            tagType="warning"
                        />
                        <ActionRow
                            to="/receptionist/appointments"
                            title="Appointments"
                            description="Book, reschedule or cancel patient appointments"
                            last
                        />
                    </div>
                </div>

            </div>
        </Layout>
    );
}

export default ReceptionistDashboard;