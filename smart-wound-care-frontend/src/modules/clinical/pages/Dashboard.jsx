import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Activity, ArrowUpRight } from 'lucide-react';
import axios from 'axios';
import Layout from '../../../common/components/Layout';

// The metric tiles that used to live on this page moved to the top-level
// Dashboard (/doctor) — see modules/patient/pages/DoctorDashboard.jsx. This
// page keeps the actual table + filtering. A tile there links here with
// ?filter=<label>, which is read below to pre-select the matching tab.
const FILTERS = [
    'All',
    'Total Patients',
    'Total Wounds',
    'Active Wounds',
    "Today's Assessments",
    'Follow-ups Due',
    'Healing Wounds',
    'Needs Doctor Review',
    'Completed / Archived',
];

const FILTER_COUNT_KEY = {
    'Total Patients': 'totalPatients',
    'Total Wounds': 'totalWounds',
    'Active Wounds': 'activeWounds',
    "Today's Assessments": 'todaysAssessments',
    'Follow-ups Due': 'followUpsDue',
    'Healing Wounds': 'healing',
    'Needs Doctor Review': 'needsReview',
    'Completed / Archived': 'completedCases',
};

const filterColors = {
    'Total Patients': '#8b5cf6',
    'Total Wounds': '#6366f1',
    'Active Wounds': '#0ea5e9',
    "Today's Assessments": '#3b82f6',
    'Follow-ups Due': '#eab308',
    'Healing Wounds': '#10b981',
    'Needs Doctor Review': '#ef4444',
    'Completed / Archived': '#64748b',
};

export default function Dashboard() {
    const role = (localStorage.getItem('role') || 'doctor').toLowerCase();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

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

    const [categorizedLists, setCategorizedLists] = useState({ 'All': [] });
    const [activeFilter, setActiveFilter] = useState(() => {
        const fromUrl = searchParams.get('filter');
        return fromUrl && FILTERS.includes(fromUrl) ? fromUrl : 'All';
    });

    const [loading, setLoading] = useState(true);

    const token = localStorage.getItem('token');

    useEffect(() => {
        fetchData();
        const interval = setInterval(() => {
            fetchData(true);
        }, 6000);
        return () => clearInterval(interval);
    }, []);

    // Keep the tab in sync if the doctor arrives (or re-arrives) via a
    // Dashboard tile link, e.g. /clinical?filter=Needs%20Doctor%20Review.
    useEffect(() => {
        const fromUrl = searchParams.get('filter');
        if (fromUrl && FILTERS.includes(fromUrl) && fromUrl !== activeFilter) {
            setActiveFilter(fromUrl);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams]);

    const selectFilter = (label) => {
        setActiveFilter(label);
        if (label === 'All') {
            setSearchParams({});
        } else {
            setSearchParams({ filter: label });
        }
    };

    const fetchData = async (isBackground = false) => {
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

                const formatCase = (c) => {
                    const p = fetchedPatients.find(pat => pat.patientId === c.patientId);
                    return {
                        patientIdDisplay: p ? p.patientId : `P${String(c.patientId).padStart(3, '0')}`,
                        patientId: c.patientId,
                        caseId: c.id,
                        woundIdDisplay: c.woundId || `W-${c.id}`,
                        status: c.status
                    };
                };

                const allFormatted = fetchedCases.map(formatCase);

                // Fetch assessments for all active to calculate 'Today's Assessments' and 'Needs Review'
                const assessmentPromises = activeOnly.map(c =>
                    axios.get(`http://localhost:8080/api/assessments/wound/${c.id}?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] }))
                );
                const assessmentResults = await Promise.all(assessmentPromises);

                let todaysList = [];
                let reviewList = [];

                const todayStr = new Date().toISOString().split('T')[0];

                activeOnly.forEach((c, index) => {
                    const caseAssessments = assessmentResults[index].data || [];

                    let hasToday = false;
                    caseAssessments.forEach(a => {
                        if (a.assessmentDate && a.assessmentDate.startsWith(todayStr)) {
                            hasToday = true;
                        }
                    });
                    if (hasToday) todaysList.push(c);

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

                        if (requiresReview) reviewList.push(c);
                    }
                });

                const activeWoundsList = fetchedCases.filter(c => activeStatuses.includes(c.status));
                const followUpsDueList = fetchedCases.filter(c => c.status === 'Follow-up Required');
                const healingList = fetchedCases.filter(c => c.status === 'Healing');
                const completedCasesList = fetchedCases.filter(c => !activeStatuses.includes(c.status));

                setMetrics({
                    totalPatients: fetchedPatients.length,
                    totalWounds: fetchedCases.length,
                    activeWounds: activeWoundsList.length,
                    todaysAssessments: todaysList.length,
                    followUpsDue: followUpsDueList.length,
                    healing: healingList.length,
                    needsReview: reviewList.length,
                    completedCases: completedCasesList.length
                });

                setCategorizedLists({
                    'All': allFormatted.sort((a, b) => b.caseId - a.caseId),
                    'Total Patients': allFormatted,
                    'Total Wounds': allFormatted,
                    'Active Wounds': activeWoundsList.map(formatCase),
                    'Today\'s Assessments': todaysList.map(formatCase),
                    'Follow-ups Due': followUpsDueList.map(formatCase),
                    'Healing Wounds': healingList.map(formatCase),
                    'Needs Doctor Review': reviewList.map(formatCase),
                    'Completed / Archived': completedCasesList.map(formatCase)
                });

            }
        } catch (err) {
            console.error('Error fetching dashboard data:', err);
        } finally {
            if (!isBackground) setLoading(false);
        }
    };

    if (loading) {
        return (
            <Layout pageTitle="Wound Care" role={role}>
                <div style={{ padding: '2rem', textAlign: 'center', minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                        <Activity className="spinner" size={48} color="var(--color-primary)" />
                        <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.1rem', fontWeight: 500 }}>Loading Wound Care Data...</p>
                    </div>
                </div>
            </Layout>
        );
    }

    const displayList = categorizedLists[activeFilter] || categorizedLists['All'];
    const isFiltered = activeFilter !== 'All';

    return (
        <Layout pageTitle="Wound Care" role={role}>
            <div style={{ width: '100%', maxWidth: '100%', margin: '0 auto', padding: '1.5rem 3rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <div>
                        <h1 className="page-title" style={{ margin: 0 }}>
                            Wound Care
                        </h1>
                        <p className="page-description" style={{ margin: '0.5rem 0 0 0' }}>All wound cases and assessments — filter by category below.</p>
                    </div>
                </div>

                {/* Filter tabs — replaces the metric-card grid, which moved to the Dashboard page */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.5rem' }}>
                    {FILTERS.map((label) => {
                        const isActive = activeFilter === label;
                        const color = filterColors[label] || 'var(--color-primary)';
                        const count = label === 'All' ? categorizedLists['All']?.length ?? 0 : metrics[FILTER_COUNT_KEY[label]] ?? 0;
                        return (
                            <button
                                key={label}
                                onClick={() => selectFilter(label)}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.4rem',
                                    padding: '0.45rem 0.9rem',
                                    borderRadius: '9999px',
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    border: `1px solid ${isActive ? color : '#e2e8f0'}`,
                                    background: isActive ? color : '#fff',
                                    color: isActive ? '#fff' : '#475569',
                                    transition: 'all 0.15s ease',
                                }}
                            >
                                {label}
                                <span style={{
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    padding: '0.05rem 0.4rem',
                                    borderRadius: '9999px',
                                    background: isActive ? 'rgba(255,255,255,0.25)' : '#f1f5f9',
                                    color: isActive ? '#fff' : '#64748b',
                                }}>
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Filtered Patients Table */}
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1rem' }}>
                        <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', margin: 0, color: isFiltered ? filterColors[activeFilter] : 'var(--color-text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {isFiltered && <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: filterColors[activeFilter] }}></div>}
                            {isFiltered ? `${activeFilter} (${displayList.length})` : `All Wound Cases (${displayList.length})`}
                        </h2>
                        {isFiltered && (
                            <button
                                onClick={() => selectFilter('All')}
                                style={{ background: 'none', border: 'none', color: filterColors[activeFilter], fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>
                                Clear Filter
                            </button>
                        )}
                    </div>

                    <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
                        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                            <thead style={{ background: '#f1f5f9' }}>
                            <tr style={{ color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase' }}>
                                <th style={{ padding: '1rem', fontWeight: 600 }}>Patient</th>
                                <th style={{ padding: '1rem', fontWeight: 600 }}>Wound</th>
                                <th style={{ padding: '1rem', fontWeight: 600 }}>Status</th>
                                <th style={{ padding: '1rem', fontWeight: 600, textAlign: 'right' }}>Action</th>
                            </tr>
                            </thead>
                            <tbody>
                            {displayList.length > 0 ? displayList.map((rp, idx) => (
                                <tr key={idx} style={{ borderTop: '1px solid #e2e8f0', transition: 'background 0.2s', ':hover': { background: '#f8fafc' } }}>
                                    <td style={{ padding: '1rem', fontWeight: 600, color: '#334155' }}>
                                        {rp.patientIdDisplay}
                                    </td>
                                    <td style={{ padding: '1rem', color: '#64748b' }}>
                                        {rp.woundIdDisplay}
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                <span style={{
                                    display: 'inline-block',
                                    padding: '0.25rem 0.75rem',
                                    borderRadius: '9999px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    background: rp.status === 'Healing' || rp.status === 'Healed' ? '#dcfce7' :
                                        rp.status === 'Follow-up Required' ? '#fef9c3' :
                                            rp.status === 'Under Treatment' ? '#ffedd5' :
                                                rp.status === 'New' ? '#e0f2fe' : '#f1f5f9',
                                    color: rp.status === 'Healing' || rp.status === 'Healed' ? '#15803d' :
                                        rp.status === 'Follow-up Required' ? '#a16207' :
                                            rp.status === 'Under Treatment' ? '#c2410c' :
                                                rp.status === 'New' ? '#0369a1' : '#475569',
                                }}>
                                    {rp.status}
                                </span>
                                    </td>
                                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                                        <button
                                            className="btn btn-sm"
                                            onClick={() => navigate(`/patients/${rp.patientId}?caseId=${rp.caseId}`)}
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.25rem',
                                                padding: '0.35rem 0.75rem',
                                                background: 'var(--color-primary)',
                                                color: '#fff',
                                                border: 'none',
                                                borderRadius: '6px',
                                                fontSize: '0.8rem',
                                                fontWeight: 600,
                                                cursor: 'pointer'
                                            }}
                                        >
                                            View <ArrowUpRight size={14} />
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                                        No cases found for this category.
                                    </td>
                                </tr>
                            )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* End Layout */}
                <div style={{ borderTop: '2px solid var(--color-border)', paddingTop: '1rem', marginTop: '2.5rem', textAlign: 'center' }}>
                    <p style={{ color: '#94a3b8', fontSize: '0.8rem', margin: 0 }}>Clinical Wound Care Management System</p>
                </div>

            </div>
        </Layout>
    );
}