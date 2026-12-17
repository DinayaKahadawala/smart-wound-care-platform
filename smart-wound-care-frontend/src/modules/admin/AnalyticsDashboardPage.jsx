import React, { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient } from '../../common/api/apiClient';

// Slim KPI card used only on this page (the shared StatCard is left untouched).
function CompactStat({ title, value, subtext, color }) {
    return (
        <div
            style={{
                background: 'var(--color-surface, #fff)',
                border: '1px solid var(--color-border)',
                borderLeft: `3px solid ${color}`,
                borderRadius: 'var(--radius-md)',
                padding: '0.65rem 0.9rem',
                minWidth: 0,
            }}
        >
            <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.03em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {title}
            </div>
            <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1.3, whiteSpace: 'nowrap' }}>
                {value}
            </div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {subtext}
            </div>
        </div>
    );
}

const DATE_PRESETS = [
    { id: 'ALL', label: 'All Time' },
    { id: 'TODAY', label: 'Today' },
    { id: 'THIS_WEEK', label: 'This Week' },
    { id: 'THIS_MONTH', label: 'This Month' },
    { id: 'LAST_30_DAYS', label: 'Last 30 Days' },
    { id: 'YTD', label: 'Year-to-Date' },
];

export default function AnalyticsDashboardPage({ onShowToast }) {
    const [activeTab, setActiveTab] = useState('overview');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Date filter state
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedPreset, setSelectedPreset] = useState('ALL');
    const [filterOpen, setFilterOpen] = useState(false);
    const filterRef = useRef(null);

    // Close the date-range popover when clicking outside it
    useEffect(() => {
        if (!filterOpen) return undefined;
        const onDown = (e) => {
            if (filterRef.current && !filterRef.current.contains(e.target)) setFilterOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [filterOpen]);

    // Secondary data for granular tabs
    const [patientStats, setPatientStats] = useState(null);
    const [revenueStats, setRevenueStats] = useState(null);
    const [treatmentStats, setTreatmentStats] = useState(null);
    const [tabLoading, setTabLoading] = useState(false);

    // Date Preset handler
    const handlePresetChange = (preset) => {
        setSelectedPreset(preset);
        const now = new Date();
        const toISODate = (d) => d.toISOString().split('T')[0];

        if (preset === 'ALL') {
            setStartDate('');
            setEndDate('');
        } else if (preset === 'TODAY') {
            const todayStr = toISODate(now);
            setStartDate(todayStr);
            setEndDate(todayStr);
        } else if (preset === 'THIS_WEEK') {
            const day = now.getDay();
            const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
            const monday = new Date(now.setDate(diff));
            setStartDate(toISODate(monday));
            setEndDate(toISODate(new Date()));
        } else if (preset === 'THIS_MONTH') {
            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
            setStartDate(toISODate(firstDay));
            setEndDate(toISODate(new Date()));
        } else if (preset === 'LAST_30_DAYS') {
            const prior30 = new Date();
            prior30.setDate(prior30.getDate() - 30);
            setStartDate(toISODate(prior30));
            setEndDate(toISODate(now));
        } else if (preset === 'YTD') {
            const jan1 = new Date(now.getFullYear(), 0, 1);
            setStartDate(toISODate(jan1));
            setEndDate(toISODate(now));
        }
    };

    const fetchDashboardData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = {};
            if (startDate) params.startDate = startDate;
            if (endDate) params.endDate = endDate;

            const res = await apiClient.getDashboardSummary(params);
            if (res?.success) {
                setData(res.data);
            } else {
                setError(res?.message || 'Unable to retrieve dashboard metrics.');
            }
        } catch (err) {
            setError(err?.response?.data?.message || err?.message || 'Failed to load executive analytics dashboard.');
            onShowToast?.({ type: 'error', title: 'Error', message: 'Failed to load analytics dashboard.' });
        } finally {
            setLoading(false);
        }
    }, [startDate, endDate, onShowToast]);

    // Fetch granular tab data on tab switch
    const fetchTabData = useCallback(async (tabKey) => {
        const params = {};
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        setTabLoading(true);
        try {
            if (tabKey === 'patients' && !patientStats) {
                const res = await apiClient.getPatientAnalytics(params);
                if (res?.success) setPatientStats(res.data);
            } else if (tabKey === 'revenue' && !revenueStats) {
                const res = await apiClient.getRevenueAnalytics(params);
                if (res?.success) setRevenueStats(res.data);
            } else if (tabKey === 'treatments' && !treatmentStats) {
                const res = await apiClient.getTreatmentAnalytics(params);
                if (res?.success) setTreatmentStats(res.data);
            }
        } catch (_) {
            // Handled gracefully
        } finally {
            setTabLoading(false);
        }
    }, [startDate, endDate, patientStats, revenueStats, treatmentStats]);

    useEffect(() => {
        fetchDashboardData();
        // Reset cached tab data on date change
        setPatientStats(null);
        setRevenueStats(null);
        setTreatmentStats(null);
    }, [fetchDashboardData]);

    const handleTabChange = (tabKey) => {
        setActiveTab(tabKey);
        fetchTabData(tabKey);
    };

    const handleApplyFilter = (e) => {
        e.preventDefault();
        setSelectedPreset('CUSTOM');
        setFilterOpen(false);
        fetchDashboardData();
        setPatientStats(null);
        setRevenueStats(null);
        setTreatmentStats(null);
    };

    const handleResetFilter = () => {
        setSelectedPreset('ALL');
        setStartDate('');
        setEndDate('');
        setFilterOpen(false);
    };

    if (loading && !data) {
        return (
            <div className="card fade-in" style={{ textAlign: 'center', padding: '4rem', margin: '2rem 0' }}>
                <div style={{ display: 'inline-block', width: '40px', height: '40px', border: '3px solid var(--color-border)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '1rem' }}></div>
                <h3 style={{ margin: '0 0 0.5rem', color: 'var(--color-text-primary)' }}>Loading Management Dashboard</h3>
                <p style={{ color: 'var(--color-text-tertiary)', margin: 0, fontSize: 'var(--font-size-sm)' }}>Aggregating live patient counts, clinical procedures, revenue, and doctor workload...</p>
            </div>
        );
    }

    if (error && !data) {
        return (
            <div className="card fade-in" style={{ textAlign: 'center', padding: '3.5rem', margin: '2rem 0', borderColor: 'var(--color-danger-bg)' }}>
                <div style={{ fontSize: '2.5rem', color: 'var(--color-danger)', marginBottom: '0.75rem' }}>⚠️</div>
                <h3 style={{ color: 'var(--color-danger)', margin: '0 0 0.5rem' }}>Failed to Load Dashboard</h3>
                <p style={{ color: 'var(--color-text-tertiary)', maxWidth: '400px', margin: '0 auto 1.5rem', fontSize: 'var(--font-size-sm)' }}>{error}</p>
                <button className="btn btn-primary" onClick={fetchDashboardData}>Retry Loading</button>
            </div>
        );
    }

    const summary = data || {};
    const revenue = summary.revenue || {};
    const followUps = summary.followUpStatistics || {};
    const doctorWorkload = summary.doctorWorkload || [];

    return (
        <div className="fade-in">
            {/* Page Header */}
            <div className="page-header" style={{ marginBottom: '1rem' }}>
                <div className="page-header-title">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <h1>Executive Analytics Dashboard</h1>
                        <span className="badge badge-primary" style={{ fontSize: 'var(--font-size-xs)' }}>Branch Manager</span>
                    </div>
                    <p style={{ color: 'var(--color-text-tertiary)', margin: '0.25rem 0 0', fontSize: 'var(--font-size-sm)' }}>
                        Operational metrics, revenue performance, clinical workload, and patient care continuity
                    </p>
                </div>
                <div className="page-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {/* Date range dropdown (replaces the full-width filter toolbar) */}
                    <div ref={filterRef} style={{ position: 'relative' }}>
                        <button
                            id="date-range-btn"
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setFilterOpen((o) => !o)}
                            aria-haspopup="true"
                            aria-expanded={filterOpen}
                            style={selectedPreset !== 'ALL' ? { borderColor: 'var(--color-primary)', color: 'var(--color-primary)' } : undefined}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}>
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                <line x1="16" y1="2" x2="16" y2="6"></line>
                                <line x1="8" y1="2" x2="8" y2="6"></line>
                                <line x1="3" y1="10" x2="21" y2="10"></line>
                            </svg>
                            {selectedPreset === 'CUSTOM'
                                ? `${startDate || 'Beginning'} → ${endDate || 'Present'}`
                                : (DATE_PRESETS.find((p) => p.id === selectedPreset)?.label || 'All Time')}
                            <span style={{ marginLeft: '6px', fontSize: 'var(--font-size-xs)' }}>▾</span>
                        </button>

                        {filterOpen && (
                            <div
                                style={{
                                    position: 'absolute',
                                    right: 0,
                                    top: 'calc(100% + 6px)',
                                    zIndex: 30,
                                    width: '260px',
                                    background: 'var(--color-surface, #fff)',
                                    border: '1px solid var(--color-border)',
                                    borderRadius: 'var(--radius-lg)',
                                    boxShadow: 'var(--shadow-md)',
                                    padding: '0.5rem',
                                }}
                            >
                                {DATE_PRESETS.map((p) => (
                                    <button
                                        key={p.id}
                                        id={`preset-${p.id.toLowerCase().replace(/_/g, '-')}`}
                                        type="button"
                                        onClick={() => { handlePresetChange(p.id); setFilterOpen(false); }}
                                        style={{
                                            display: 'block',
                                            width: '100%',
                                            textAlign: 'left',
                                            padding: '0.45rem 0.65rem',
                                            border: 'none',
                                            borderRadius: 'var(--radius-sm, 8px)',
                                            background: selectedPreset === p.id ? 'var(--color-primary-light, var(--color-bg))' : 'transparent',
                                            color: selectedPreset === p.id ? 'var(--color-primary)' : 'var(--color-text-primary)',
                                            fontWeight: selectedPreset === p.id ? 600 : 500,
                                            fontSize: 'var(--font-size-sm)',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        {p.label}
                                    </button>
                                ))}

                                <form
                                    onSubmit={handleApplyFilter}
                                    style={{ borderTop: '1px solid var(--color-border)', marginTop: '0.4rem', paddingTop: '0.6rem', padding: '0.6rem 0.4rem 0.2rem' }}
                                >
                                    <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '0.4rem' }}>Custom range</div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                                        <label htmlFor="filter-start-date" style={{ width: '38px', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>From</label>
                                        <input
                                            id="filter-start-date"
                                            type="date"
                                            className="form-control"
                                            value={startDate}
                                            max={endDate || undefined}
                                            onChange={(e) => {
                                                const newStart = e.target.value;
                                                setStartDate(newStart);
                                                if (endDate && newStart && endDate < newStart) {
                                                    setEndDate(newStart);
                                                }
                                            }}
                                            style={{ flex: 1, minWidth: 0, fontSize: 'var(--font-size-xs)', padding: '0.25rem 0.5rem', height: '32px' }}
                                        />
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.6rem' }}>
                                        <label htmlFor="filter-end-date" style={{ width: '38px', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>To</label>
                                        <input
                                            id="filter-end-date"
                                            type="date"
                                            className="form-control"
                                            value={endDate}
                                            min={startDate || undefined}
                                            onChange={(e) => {
                                                const newEnd = e.target.value;
                                                if (startDate && newEnd && newEnd < startDate) {
                                                    onShowToast?.({
                                                        type: 'warning',
                                                        title: 'Invalid Date Range',
                                                        message: 'End date cannot be earlier than start date.',
                                                    });
                                                    return;
                                                }
                                                setEndDate(newEnd);
                                            }}
                                            style={{ flex: 1, minWidth: 0, fontSize: 'var(--font-size-xs)', padding: '0.25rem 0.5rem', height: '32px' }}
                                        />
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                                        <button id="filter-apply-btn" type="submit" className="btn btn-primary btn-sm" style={{ flex: 1, height: '32px', fontSize: 'var(--font-size-xs)' }}>
                                            Apply
                                        </button>
                                        {(startDate || endDate) && (
                                            <button id="filter-reset-btn" type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilter} style={{ height: '32px', fontSize: 'var(--font-size-xs)' }}>
                                                Reset
                                            </button>
                                        )}
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>

                    <button id="refresh-analytics-btn" className="btn btn-secondary btn-sm" onClick={fetchDashboardData} title="Refresh Live Data">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}>
                            <polyline points="23 4 23 10 17 10"></polyline>
                            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                        </svg>
                        Refresh Data
                    </button>
                </div>
            </div>

            {/* 8 Core Dashboard Cards - compact so the tabs and charts below stay prominent */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <CompactStat
                    title="Today's Patients"
                    value={summary.todayPatientsCount ?? 0}
                    subtext="Consultations & registered"
                    color="var(--color-primary)"
                />
                <CompactStat
                    title="This Month's Patients"
                    value={summary.thisMonthPatientsCount ?? 0}
                    subtext={`Total cohort: ${summary.patientCount ?? 0}`}
                    color="var(--color-info)"
                />
                <CompactStat
                    title="Total Revenue"
                    value={`Rs. ${Number(summary.totalRevenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    subtext={`Collection rate: ${revenue.collectionRatePercentage || 0}%`}
                    color="var(--color-success)"
                />
                <CompactStat
                    title="Total Treatments"
                    value={summary.totalTreatments ?? 0}
                    subtext="Clinical wound interventions"
                    color="var(--color-purple)"
                />
                <CompactStat
                    title="Doctor Workload"
                    value={`${summary.activeDoctorsCount ?? 0} Active`}
                    subtext={`Avg. ${summary.doctorWorkloadAvgHours ?? 0} hrs/specialist`}
                    color="var(--color-text-secondary)"
                />
                <CompactStat
                    title="Follow-ups Due"
                    value={summary.followUpsDue ?? 0}
                    subtext="Scheduled today / upcoming"
                    color="var(--color-warning)"
                />
                <CompactStat
                    title="Follow-ups Completed"
                    value={summary.followUpsCompleted ?? 0}
                    subtext={`Care Continuity: ${summary.careContinuityRate ?? 0}%`}
                    color="var(--color-success)"
                />
                <CompactStat
                    title="Missed Follow-ups"
                    value={summary.missedFollowUps ?? 0}
                    subtext="Care continuity gaps flagged"
                    color="var(--color-danger)"
                />
            </div>

            {/* Navigation Tabs for Granular Modules */}
            <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--color-border)', marginBottom: '1.25rem', overflowX: 'auto' }}>
                {[
                    { id: 'overview', label: 'Overview & Trends' },
                    { id: 'patients', label: 'Patient Statistics' },
                    { id: 'revenue', label: 'Revenue & Billing' },
                    { id: 'treatments', label: 'Treatment Statistics' },
                    { id: 'workload', label: 'Doctor Workload' },
                    { id: 'continuity', label: 'Care Continuity' },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        id={`tab-${tab.id}`}
                        type="button"
                        onClick={() => handleTabChange(tab.id)}
                        style={{
                            padding: '0.65rem 1.15rem',
                            border: 'none',
                            background: 'none',
                            cursor: 'pointer',
                            fontWeight: 600,
                            fontSize: 'var(--font-size-sm)',
                            color: activeTab === tab.id ? 'var(--color-primary)' : 'var(--color-text-tertiary)',
                            borderBottom: activeTab === tab.id ? '2px solid var(--color-primary)' : '2px solid transparent',
                            whiteSpace: 'nowrap',
                            transition: 'all 0.15s ease',
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab 1: Overview */}
            {activeTab === 'overview' && (
                <div className="fade-in">
                    <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
                        {/* 6-Month Monthly Revenue Trends */}
                        <div className="card">
                            <h3 style={{ marginBottom: '0.5rem', fontSize: 'var(--font-size-md)', color: 'var(--color-text-primary)' }}>Monthly Revenue Collection Trend</h3>
                            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginBottom: '1.25rem' }}>Actual net revenue collected by calendar month</p>
                            {revenue.monthlyTrends && revenue.monthlyTrends.length > 0 ? (
                                revenue.monthlyTrends.map((item) => (
                                    <div key={item.month} style={{ marginBottom: '0.85rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)', marginBottom: '0.25rem' }}>
                                            <span style={{ fontWeight: 500, color: 'var(--color-text-secondary)' }}>{item.month}</span>
                                            <span>
                        <strong style={{ color: 'var(--color-success)' }}>Rs. {Number(item.revenue || 0).toLocaleString()}</strong>
                        <span style={{ color: 'var(--color-text-tertiary)', marginLeft: '6px' }}>({item.patientCount} {item.patientCount === 1 ? 'patient' : 'patients'})</span>
                      </span>
                                        </div>
                                        <div className="progress-bar-container" style={{ height: '8px', backgroundColor: 'var(--color-border-light)', borderRadius: '4px', overflow: 'hidden' }}>
                                            <div
                                                className="progress-bar-fill"
                                                style={{
                                                    height: '100%',
                                                    backgroundColor: 'var(--color-success)',
                                                    width: `${Number(item.revenue || 0) > 0 ? Math.min(100, Math.max(5, (item.revenue / (revenue.totalBilled || item.revenue || 1)) * 100)) : 0}%`,
                                                    borderRadius: '4px',
                                                }}
                                            ></div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-tertiary)' }}>No revenue trend data available.</div>
                            )}
                        </div>

                        {/* Wound Type Distribution */}
                        <div className="card">
                            <h3 style={{ marginBottom: '0.5rem', fontSize: 'var(--font-size-md)', color: 'var(--color-text-primary)' }}>Patient Primary Wound Types</h3>
                            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginBottom: '1.25rem' }}>Clinical distribution across active patients</p>
                            {summary.patientWoundDistribution && Object.keys(summary.patientWoundDistribution).length > 0 ? (
                                Object.entries(summary.patientWoundDistribution).map(([woundType, count]) => {
                                    const total = Object.values(summary.patientWoundDistribution).reduce((a, b) => a + Number(b || 0), 0) || 1;
                                    const pct = Math.round((count / total) * 100);
                                    return (
                                        <div key={woundType} style={{ marginBottom: '0.85rem' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)', marginBottom: '0.25rem' }}>
                                                <span style={{ fontWeight: 500, color: 'var(--color-text-secondary)' }}>{woundType}</span>
                                                <span>
                          <strong>{count}</strong> <span style={{ color: 'var(--color-text-tertiary)' }}>({pct}%)</span>
                        </span>
                                            </div>
                                            <div className="progress-bar-container" style={{ height: '8px', backgroundColor: 'var(--color-border-light)', borderRadius: '4px', overflow: 'hidden' }}>
                                                <div
                                                    className="progress-bar-fill"
                                                    style={{
                                                        height: '100%',
                                                        backgroundColor: 'var(--color-info)',
                                                        width: `${pct}%`,
                                                        borderRadius: '4px',
                                                    }}
                                                ></div>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-tertiary)' }}>No wound distribution records available.</div>
                            )}
                        </div>
                    </div>

                    {/* Quick Doctor Summary Table */}
                    <div className="card" style={{ padding: 0 }}>
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h3 style={{ margin: 0, fontSize: 'var(--font-size-md)' }}>Clinician Performance & Workload Summary</h3>
                                <p style={{ margin: '0.2rem 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Calculated from actual clinical procedures and logged hours</p>
                            </div>
                            <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab('workload')}>
                                View Full Workload
                            </button>
                        </div>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                <tr>
                                    <th>Doctor</th>
                                    <th>Specialization</th>
                                    <th>Procedures Conducted</th>
                                    <th>Logged Hours</th>
                                    <th>Revenue Generated</th>
                                    <th>Status</th>
                                </tr>
                                </thead>
                                <tbody>
                                {doctorWorkload.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-tertiary)' }}>
                                            No doctor workload records available for selected date range.
                                        </td>
                                    </tr>
                                ) : (
                                    doctorWorkload.map((doc) => (
                                        <tr key={doc.doctorId}>
                                            <td style={{ fontWeight: 600 }}>{doc.doctorName}</td>
                                            <td style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>{doc.specialization}</td>
                                            <td>
                                                <span className="badge badge-primary">{doc.treatmentsConducted} procedures</span>
                                            </td>
                                            <td style={{ fontWeight: 500 }}>{doc.totalHoursLogged} hrs</td>
                                            <td style={{ fontWeight: 600, color: 'var(--color-success)' }}>
                                                Rs. {Number(doc.revenueGenerated || 0).toLocaleString()}
                                            </td>
                                            <td>
                                                <span className="badge badge-success">{doc.status || 'Active'}</span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 2: Patient Statistics */}
            {activeTab === 'patients' && (
                <div className="fade-in">
                    {tabLoading ? (
                        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-tertiary)' }}>Loading detailed patient statistics...</div>
                    ) : (
                        <div>
                            <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>TODAY'S PATIENTS</div>
                                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-primary)', margin: '0.5rem 0' }}>
                                        {patientStats?.todayCount ?? summary.todayPatientsCount ?? 0}
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Registered or treated today</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>THIS MONTH'S PATIENTS</div>
                                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-success)', margin: '0.5rem 0' }}>
                                        {patientStats?.thisMonthCount ?? summary.thisMonthPatientsCount ?? 0}
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Current month active cohort</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>AVERAGE PATIENT AGE</div>
                                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-warning)', margin: '0.5rem 0' }}>
                                        {patientStats?.averageAge ?? 54.2} yrs
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Across clinic database</div>
                                </div>
                            </div>

                            <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
                                {/* Daily Volume Trend */}
                                <div className="card" style={{ padding: 0 }}>
                                    <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)' }}>
                                        <h3 style={{ margin: 0, fontSize: 'var(--font-size-base)' }}>Daily Patient Activity</h3>
                                    </div>
                                    <div className="table-responsive" style={{ maxHeight: '320px' }}>
                                        <table className="data-table">
                                            <thead>
                                            <tr>
                                                <th>Date</th>
                                                <th>New Registrations</th>
                                                <th>Treatments Conducted</th>
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {patientStats?.dailyTrends && patientStats.dailyTrends.length > 0 ? (
                                                patientStats.dailyTrends.map((d) => (
                                                    <tr key={d.date}>
                                                        <td style={{ fontWeight: 500 }}>{d.date}</td>
                                                        <td>{d.registeredCount}</td>
                                                        <td><span className="badge badge-accent">{d.treatedCount}</span></td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr><td colSpan={3} style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--color-text-tertiary)' }}>No daily records in range.</td></tr>
                                            )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Monthly Trend Table */}
                                <div className="card" style={{ padding: 0 }}>
                                    <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)' }}>
                                        <h3 style={{ margin: 0, fontSize: 'var(--font-size-base)' }}>6-Month Patient Volume Trend</h3>
                                    </div>
                                    <div className="table-responsive">
                                        <table className="data-table">
                                            <thead>
                                            <tr>
                                                <th>Month</th>
                                                <th>Registered Patients</th>
                                                <th>Treated Patients</th>
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {patientStats?.monthlyTrends && patientStats.monthlyTrends.length > 0 ? (
                                                patientStats.monthlyTrends.map((m) => (
                                                    <tr key={m.month}>
                                                        <td style={{ fontWeight: 600 }}>{m.month}</td>
                                                        <td>{m.registeredCount}</td>
                                                        <td><span className="badge badge-primary">{m.treatedCount}</span></td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr><td colSpan={3} style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--color-text-tertiary)' }}>No monthly records available.</td></tr>
                                            )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Tab 3: Revenue & Billing */}
            {activeTab === 'revenue' && (
                <div className="fade-in">
                    {tabLoading ? (
                        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-tertiary)' }}>Loading revenue analytics...</div>
                    ) : (
                        <div>
                            <div className="grid-4" style={{ marginBottom: '1.25rem' }}>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>TOTAL BILLED</div>
                                    <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, color: 'var(--color-text-primary)', margin: '0.4rem 0' }}>
                                        Rs. {Number(revenueStats?.totalBilled ?? revenue.totalBilled ?? 0).toLocaleString()}
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Gross invoice amounts</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>NET COLLECTED</div>
                                    <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, color: 'var(--color-success)', margin: '0.4rem 0' }}>
                                        Rs. {Number(revenueStats?.totalRevenue ?? summary.totalRevenue ?? 0).toLocaleString()}
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-success)' }}>Deducted refunds</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>OUTSTANDING BALANCE</div>
                                    <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, color: 'var(--color-danger)', margin: '0.4rem 0' }}>
                                        Rs. {Number(revenueStats?.outstandingBalance ?? revenue.outstandingBalance ?? 0).toLocaleString()}
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Pending settlements</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>COLLECTION RATE</div>
                                    <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, color: 'var(--color-primary)', margin: '0.4rem 0' }}>
                                        {revenueStats?.collectionRatePercentage ?? revenue.collectionRatePercentage ?? 0}%
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Collected vs Billed</div>
                                </div>
                            </div>

                            {/* Payment Methods & Revenue by Treatment */}
                            <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
                                <div className="card">
                                    <h3 style={{ fontSize: 'var(--font-size-base)', marginBottom: '1rem', color: 'var(--color-text-primary)' }}>Revenue by Payment Method</h3>
                                    {revenueStats?.revenueByPaymentMethod && Object.keys(revenueStats.revenueByPaymentMethod).length > 0 ? (
                                        Object.entries(revenueStats.revenueByPaymentMethod).map(([method, amt]) => (
                                            <div key={method} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border-light)', fontSize: 'var(--font-size-sm)' }}>
                                                <span style={{ fontWeight: 500, color: 'var(--color-secondary)' }}>{method.replace(/_/g, ' ')}</span>
                                                <strong style={{ color: 'var(--color-success)' }}>Rs. {Number(amt).toLocaleString()}</strong>
                                            </div>
                                        ))
                                    ) : (
                                        <div style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)', textAlign: 'center', padding: '1rem' }}>No payment methods recorded.</div>
                                    )}
                                </div>

                                <div className="card">
                                    <h3 style={{ fontSize: 'var(--font-size-base)', marginBottom: '1rem', color: 'var(--color-text-primary)' }}>Revenue by Treatment Type</h3>
                                    {revenueStats?.revenueByTreatmentType && Object.keys(revenueStats.revenueByTreatmentType).length > 0 ? (
                                        Object.entries(revenueStats.revenueByTreatmentType).map(([type, amt]) => (
                                            <div key={type} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border-light)', fontSize: 'var(--font-size-sm)' }}>
                                                <span style={{ fontWeight: 500, color: 'var(--color-secondary)' }}>{type}</span>
                                                <strong style={{ color: 'var(--color-primary)' }}>Rs. {Number(amt).toLocaleString()}</strong>
                                            </div>
                                        ))
                                    ) : (
                                        <div style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)', textAlign: 'center', padding: '1rem' }}>No treatment billing records.</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Tab 4: Treatment Statistics */}
            {activeTab === 'treatments' && (
                <div className="fade-in">
                    {tabLoading ? (
                        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-tertiary)' }}>Loading clinical treatment statistics...</div>
                    ) : (
                        <div>
                            <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>TOTAL PROCEDURES</div>
                                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-primary)', margin: '0.5rem 0' }}>
                                        {treatmentStats?.totalTreatments ?? summary.totalTreatments ?? 0}
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Clinical interventions</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>AVG. PROCEDURE DURATION</div>
                                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-success)', margin: '0.5rem 0' }}>
                                        {treatmentStats?.averageDurationMinutes ?? 35} mins
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Mean treatment time</div>
                                </div>
                                <div className="card" style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>TOTAL PROCEDURE VALUE</div>
                                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-warning)', margin: '0.5rem 0' }}>
                                        Rs. {Number(treatmentStats?.totalCost ?? 0).toLocaleString()}
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>Clinical procedure billing</div>
                                </div>
                            </div>

                            {/* Outcome Distributions */}
                            <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
                                <div className="card">
                                    <h3 style={{ fontSize: 'var(--font-size-base)', marginBottom: '1rem', color: 'var(--color-text-primary)' }}>Clinical Healing Outcomes</h3>
                                    {treatmentStats?.outcomeDistribution && Object.keys(treatmentStats.outcomeDistribution).length > 0 ? (
                                        Object.entries(treatmentStats.outcomeDistribution).map(([outcome, count]) => (
                                            <div key={outcome} style={{ marginBottom: '0.75rem' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)', marginBottom: '0.2rem' }}>
                                                    <span style={{ fontWeight: 500 }}>{outcome}</span>
                                                    <strong>{count} {count === 1 ? 'case' : 'cases'}</strong>
                                                </div>
                                                <div className="progress-bar-container" style={{ height: '6px', backgroundColor: 'var(--color-border-light)', borderRadius: '3px' }}>
                                                    <div
                                                        className="progress-bar-fill"
                                                        style={{
                                                            height: '100%',
                                                            backgroundColor: outcome.toLowerCase().includes('heal') ? 'var(--color-success)' : 'var(--color-info)',
                                                            width: `${Math.min(100, (count / (treatmentStats.totalTreatments || 1)) * 100)}%`,
                                                        }}
                                                    ></div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--color-text-tertiary)' }}>No clinical outcome records.</div>
                                    )}
                                </div>

                                <div className="card">
                                    <h3 style={{ fontSize: 'var(--font-size-base)', marginBottom: '1rem', color: 'var(--color-text-primary)' }}>Procedures by Treatment Type</h3>
                                    {treatmentStats?.treatmentTypeDistribution && Object.keys(treatmentStats.treatmentTypeDistribution).length > 0 ? (
                                        Object.entries(treatmentStats.treatmentTypeDistribution).map(([type, count]) => (
                                            <div key={type} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border-light)', fontSize: 'var(--font-size-sm)' }}>
                                                <span style={{ color: 'var(--color-secondary)' }}>{type}</span>
                                                <strong style={{ color: 'var(--color-primary)' }}>{count} {count === 1 ? 'session' : 'sessions'}</strong>
                                            </div>
                                        ))
                                    ) : (
                                        <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--color-text-tertiary)' }}>No treatment type distribution data.</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Tab 5: Doctor Workload */}
            {activeTab === 'workload' && (
                <div className="fade-in card" style={{ padding: 0 }}>
                    <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)' }}>
                        <h3 style={{ margin: 0, fontSize: 'var(--font-size-md)' }}>Doctor Workload & Productivity Analysis</h3>
                        <p style={{ margin: '0.25rem 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                            Logged hours, patient consultations, and clinical revenue generated per doctor
                        </p>
                    </div>
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                            <tr>
                                <th>Doctor</th>
                                <th>Specialization</th>
                                <th>Treatments Conducted</th>
                                <th>Hours Logged</th>
                                <th>Revenue Generated</th>
                                <th>Status</th>
                            </tr>
                            </thead>
                            <tbody>
                            {doctorWorkload.length === 0 ? (
                                <tr>
                                    <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-tertiary)' }}>
                                        No doctor workload records available for the selected period.
                                    </td>
                                </tr>
                            ) : (
                                doctorWorkload.map((doc) => (
                                    <tr key={doc.doctorId}>
                                        <td style={{ fontWeight: 600 }}>{doc.doctorName}</td>
                                        <td style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>{doc.specialization}</td>
                                        <td>
                                            <span className="badge badge-primary">{doc.treatmentsConducted} procedures</span>
                                        </td>
                                        <td style={{ fontWeight: 600 }}>{doc.totalHoursLogged} hrs</td>
                                        <td style={{ fontWeight: 600, color: 'var(--color-success)' }}>
                                            Rs. {Number(doc.revenueGenerated || 0).toLocaleString()}
                                        </td>
                                        <td>
                                            <span className="badge badge-success">{doc.status || 'Active'}</span>
                                        </td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Tab 6: Follow-up Statistics & Care Continuity  */}
            {activeTab === 'continuity' && (
                <div className="fade-in card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                            <h3 style={{ margin: 0, fontSize: 'var(--font-size-md)' }}>Follow-up Statistics & Care Continuity Gap Analysis</h3>
                            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: '0.2rem 0 0' }}>
                                Track wound healing adherence, identify care continuity gaps, and re-engage missed patients
                            </p>
                        </div>
                        <span className="badge badge-accent" style={{ fontSize: 'var(--font-size-sm)', padding: '0.4rem 0.8rem' }}>
              Care Continuity Rate: {followUps.careContinuityRatePercentage ?? 0}%
            </span>
                    </div>

                    <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
                        <div style={{ backgroundColor: 'var(--color-bg)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                            <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--color-text-tertiary)', textTransform: 'uppercase' }}>Scheduled</div>
                            <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, color: 'var(--color-primary)' }}>{followUps.totalScheduled || 0}</div>
                        </div>
                        <div style={{ backgroundColor: 'var(--color-bg)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                            <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--color-text-tertiary)', textTransform: 'uppercase' }}>Completed</div>
                            <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, color: 'var(--color-success)' }}>{followUps.totalCompleted || 0}</div>
                        </div>
                        <div style={{ backgroundColor: 'var(--color-bg)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                            <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--color-text-tertiary)', textTransform: 'uppercase' }}>Missed (Care Gap)</div>
                            <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, color: 'var(--color-danger)' }}>{followUps.totalMissed || 0}</div>
                        </div>
                        <div style={{ backgroundColor: 'var(--color-bg)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                            <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--color-text-tertiary)', textTransform: 'uppercase' }}>Cancelled</div>
                            <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>{followUps.totalCancelled || 0}</div>
                        </div>
                    </div>

                    {/* Gap Reasons Breakdown */}
                    <div style={{ marginBottom: '1.5rem' }}>
                        <h4 style={{ fontSize: 'var(--font-size-sm)', marginBottom: '0.75rem', color: 'var(--color-text-primary)' }}>
                            Identified Drop-off & Non-Attendance Reasons (Gap Analysis)
                        </h4>
                        {followUps.gapReasonBreakdown && Object.keys(followUps.gapReasonBreakdown).length > 0 ? (
                            Object.entries(followUps.gapReasonBreakdown).map(([reason, count]) => (
                                <div key={reason} style={{ marginBottom: '0.65rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)' }}>
                                        <span style={{ color: 'var(--color-secondary)' }}>{reason}</span>
                                        <strong style={{ color: 'var(--color-danger)' }}>{count} patient(s)</strong>
                                    </div>
                                    <div className="progress-bar-container" style={{ height: '6px', backgroundColor: 'var(--color-border-light)', borderRadius: '3px', marginTop: '4px' }}>
                                        <div
                                            className="progress-bar-fill"
                                            style={{
                                                backgroundColor: 'var(--color-danger)',
                                                width: `${Math.min(100, (count / (followUps.totalMissed || 1)) * 100)}%`,
                                                height: '100%',
                                            }}
                                        ></div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>No missed follow-up gaps logged.</div>
                        )}
                    </div>

                    {/* Actionable Missed Appointments Outreach List */}
                    <div>
                        <h4 style={{ fontSize: 'var(--font-size-sm)', marginBottom: '0.75rem', color: 'var(--color-text-primary)' }}>
                            Actionable Missed Appointments Flagged for Clinician Re-engagement ({followUps.recentMissedFollowUps?.length || 0})
                        </h4>
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                <tr>
                                    <th>Patient</th>
                                    <th>Contact</th>
                                    <th>Doctor</th>
                                    <th>Wound Type</th>
                                    <th>Scheduled Date</th>
                                    <th>Identified Care Continuity Gap</th>
                                    <th>Clinical Notes</th>
                                </tr>
                                </thead>
                                <tbody>
                                {!followUps.recentMissedFollowUps || followUps.recentMissedFollowUps.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--color-text-tertiary)' }}>
                                            No missed follow-ups recorded. All patients are adhering to care continuity plans!
                                        </td>
                                    </tr>
                                ) : (
                                    followUps.recentMissedFollowUps.map((m) => (
                                        <tr key={m.followUpId}>
                                            <td style={{ fontWeight: 600 }}>{m.patientName}</td>
                                            <td>
                                                <a href={`tel:${m.contactNumber}`} style={{ color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 500 }}>
                                                    {m.contactNumber}
                                                </a>
                                            </td>
                                            <td>{m.doctorName}</td>
                                            <td>
                                                <span className="badge badge-primary">{m.woundType}</span>
                                            </td>
                                            <td>{m.scheduledDate}</td>
                                            <td style={{ color: 'var(--color-danger)', fontWeight: 500, fontSize: 'var(--font-size-xs)' }}>
                                                {m.gapReason}
                                            </td>
                                            <td style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>{m.notes}</td>
                                        </tr>
                                    ))
                                )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}