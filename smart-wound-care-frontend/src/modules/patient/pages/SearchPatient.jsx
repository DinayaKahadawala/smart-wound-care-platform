import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Avatar from '../../../common/components/Avatar';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { searchPatients, getAllActivePatients } from '../api/patientApi';

const FILTERS = ['All Patients', 'Diabetic', 'Recently Added'];
const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000; // "Recently Added" = registered in the last 24 hours

// Newest registration first. Falls back to the patient ID (PT-2026-0009 comes
// before PT-2026-0001) when two records have the same / missing created date.
const byNewest = (a, b) => {
    const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (db !== da) return db - da;
    return String(b.patientId).localeCompare(String(a.patientId));
};

function SearchPatient({ role }) {
    const [keyword, setKeyword] = useState('');
    const [results, setResults] = useState([]);
    const [activeFilter, setActiveFilter] = useState('All Patients');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const pageSize = 8;

    useEffect(() => {
        loadAll();
    }, []);

    const loadAll = async () => {
        setLoading(true);
        try {
            const res = await getAllActivePatients();
            setResults(res.data.data);
            setPage(1);
        } catch (err) {
            setError('Failed to load patients');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!keyword.trim()) {
            loadAll();
            return;
        }
        setLoading(true);
        try {
            const res = await searchPatients(keyword);
            setResults(res.data.data);
            setPage(1);
        } catch (err) {
            setError('Search failed');
        } finally {
            setLoading(false);
        }
    };

    // Every view is newest -> oldest. "Diabetic" keeps only diabetic patients;
    // "Recently Added" keeps only patients registered in the last 24 hours.
    const now = Date.now();
    const filtered = results
        .filter((p) => {
            if (activeFilter === 'Diabetic') return p.diabeticStatus;
            if (activeFilter === 'Recently Added') {
                return p.createdAt && now - new Date(p.createdAt).getTime() <= RECENT_WINDOW_MS;
            }
            return true;
        })
        .slice()
        .sort(byNewest);

    const totalPages = Math.ceil(filtered.length / pageSize) || 1;
    const pageResults = filtered.slice((page - 1) * pageSize, page * pageSize);

    return (
        <Layout pageTitle="Search Patients" role={role}>
            {role === 'receptionist' && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                    <Link className="btn btn-primary" to="/receptionist/patients/register">+ Add Patient</Link>
                </div>
            )}

            <form onSubmit={handleSearch} className="search-row">
                <input
                    className="input"
                    placeholder="Search by name, ID, or phone number"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                />
                <button className="btn btn-primary" type="submit">Search</button>
            </form>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                {FILTERS.map((f) => (
                    <button
                        key={f}
                        type="button"
                        className={`filter-pill ${activeFilter === f ? 'active' : ''}`}
                        onClick={() => { setActiveFilter(f); setPage(1); }}
                    >
                        {f}
                    </button>
                ))}
            </div>

            <ErrorMessage message={error} />
            {loading && <Loader />}

            {!loading && (
                <>
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Patient Name</th>
                            <th>Patient ID</th>
                            <th>Age / Gender</th>
                            <th>Phone Number</th>
                            <th>Registered</th>
                            <th>Actions</th>
                        </tr>
                        </thead>
                        <tbody>
                        {pageResults.map((p) => {
                            const fullName = `${p.firstName} ${p.lastName}`;
                            const age = p.dateOfBirth
                                ? new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear()
                                : '-';
                            return (
                                <tr key={p.patientId}>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <Avatar name={fullName} size={32} />
                                            <div>
                                                <div>{fullName}</div>
                                                {p.diabeticStatus && (
                                                    <div style={{ fontSize: '11px', color: 'var(--color-warning)' }}>Diabetic</div>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td>#{p.patientId}</td>
                                    <td>{age} / {p.gender || '-'}</td>
                                    <td>{p.contactNumber}</td>
                                    <td>{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '-'}</td>
                                    <td>
                                        <Link className="btn btn-primary" to={`/${role}/patients/${p.patientId}`}>View profile</Link>
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>

                    {pageResults.length === 0 && (
                        <p style={{ color: 'var(--color-text-secondary)', marginTop: '16px' }}>
                            {activeFilter === 'Recently Added' ? 'No patients were registered in the last 24 hours.' : 'No patients found.'}
                        </p>
                    )}

                    {filtered.length > pageSize && (
                        <div className="pagination">
                            <button onClick={() => setPage((p) => Math.max(1, p - 1))}>{'<'}</button>
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                                <button key={n} className={page === n ? 'active' : ''} onClick={() => setPage(n)}>{n}</button>
                            ))}
                            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>{'>'}</button>
                        </div>
                    )}
                </>
            )}
        </Layout>
    );
}

export default SearchPatient;