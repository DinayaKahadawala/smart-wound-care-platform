import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Avatar from '../../../common/components/Avatar';
import Badge from '../../../common/components/Badge';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { getAllFollowUps } from '../api/patientApi';

const badgeType = (status) => {
    if (status === 'COMPLETED') return 'success';
    if (status === 'MISSED') return 'danger';
    if (status === 'SCHEDULED') return 'info';
    return 'warning';
};

function GlobalFollowUps({ role = 'receptionist' }) {
    const [followUps, setFollowUps] = useState([]);
    const [keyword, setKeyword] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('All');
    const pageSize = 6;

    useEffect(() => {
        fetchAll();
    }, []);

    const fetchAll = async () => {
        setLoading(true);
        try {
            const res = await getAllFollowUps();
            setFollowUps(res.data.data);
        } catch (err) {
            setError('Failed to load follow-ups');
        } finally {
            setLoading(false);
        }
    };

    const filtered = followUps.filter((f) => {
        const matchesStatus = statusFilter === 'All' || f.status === statusFilter;
        if (!matchesStatus) return false;
        if (!keyword.trim()) return true;
        const k = keyword.toLowerCase();
        return (
            (f.patientName || '').toLowerCase().includes(k) ||
            (f.patientId || '').toLowerCase().includes(k) ||
            (f.createdBy || '').toLowerCase().includes(k)
        );
    });

    const upcoming = followUps.filter((f) => f.status === 'PENDING' || f.status === 'SCHEDULED').length;
    const missed = followUps.filter((f) => f.status === 'MISSED').length;
    const completedThisMonth = followUps.filter((f) => f.status === 'COMPLETED').length;

    const totalPages = Math.ceil(filtered.length / pageSize) || 1;
    const pageResults = filtered.slice((page - 1) * pageSize, page * pageSize);

    return (
        <Layout pageTitle="Follow-Up Management" role={role}>
            <h2 style={{ marginBottom: '16px' }}>Follow-Up Management</h2>

            <ErrorMessage message={error} />

            <div className="stat-grid">
                <div className="stat-card">
                    <div className="stat-label">Upcoming follow-ups</div>
                    <div className="stat-value">{upcoming}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Missed follow-ups</div>
                    <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{missed}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Completed this month</div>
                    <div className="stat-value" style={{ color: 'var(--color-success)' }}>{completedThisMonth}</div>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                {['All', 'PENDING', 'SCHEDULED', 'MISSED', 'COMPLETED'].map((s) => (
                    <button
                        key={s}
                        className={`filter-pill ${statusFilter === s ? 'active' : ''}`}
                        onClick={() => { setStatusFilter(s); setPage(1); }}
                    >
                        {s === 'All' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
                    </button>
                ))}
            </div>

            <div className="search-row">
                <input
                    className="input"
                    placeholder="Search by patient name, patient ID, or doctor"
                    value={keyword}
                    onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
                />
            </div>

            {loading && <Loader />}

            {!loading && (
                <div className="card">
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Patient</th>
                            <th>Doctor</th>
                            <th>Reason</th>
                            <th>Due Date</th>
                            <th>Status</th>
                            {role === 'receptionist' && <th>Action</th>}
                        </tr>
                        </thead>
                        <tbody>
                        {pageResults.map((f) => (
                            <tr key={f.id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Avatar name={f.patientName} size={28} />
                                        <span>{f.patientName || f.patientId}</span>
                                    </div>
                                </td>
                                <td>{f.createdBy || '-'}</td>
                                <td>{f.reason}</td>
                                <td style={{ color: f.status === 'MISSED' ? 'var(--color-danger)' : 'inherit' }}>{f.dueDate}</td>
                                <td><Badge text={f.status} type={badgeType(f.status)} /></td>
                                {role === 'receptionist' && (
                                    <td>
                                        <Link className="btn btn-secondary" to={`/receptionist/follow-ups/${f.id}`}>View</Link>
                                    </td>
                                )}
                            </tr>
                        ))}
                        </tbody>
                    </table>

                    {filtered.length === 0 && (
                        <p style={{ color: 'var(--color-text-secondary)', marginTop: '12px' }}>No follow-ups found.</p>
                    )}

                    {filtered.length > pageSize && (
                        <div className="pagination">
                            <span>Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filtered.length)} of {filtered.length}</span>
                            <button onClick={() => setPage((p) => Math.max(1, p - 1))}>{'<'}</button>
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                                <button key={n} className={page === n ? 'active' : ''} onClick={() => setPage(n)}>{n}</button>
                            ))}
                            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>{'>'}</button>
                        </div>
                    )}
                </div>
            )}
        </Layout>
    );
}

export default GlobalFollowUps;