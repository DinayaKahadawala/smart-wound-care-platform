import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Avatar from '../../../common/components/Avatar';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { getMedicalHistorySummary } from '../api/patientApi';

function MedicalRecordsList({ role = 'doctor' }) {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchSummaries();
    }, []);

    const fetchSummaries = async () => {
        setLoading(true);
        try {
            const res = await getMedicalHistorySummary();
            setRecords(res.data.data);
        } catch (err) {
            setError('Failed to load medical records summary');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout pageTitle="Medical Records" role={role}>
            <h2 style={{ marginBottom: '16px' }}>Medical Records</h2>

            <ErrorMessage message={error} />
            {loading && <Loader />}

            {!loading && (
                <div className="card">
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Patient</th>
                            <th>Patient ID</th>
                            <th>Last Updated</th>
                            <th>Recorded By</th>
                            <th>Action</th>
                        </tr>
                        </thead>
                        <tbody>
                        {records.map((r) => (
                            <tr key={r.patientId}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Avatar name={r.patientName} size={28} />
                                        <span>{r.patientName}</span>
                                    </div>
                                </td>
                                <td>#{r.patientId}</td>
                                <td>{r.lastUpdated ? new Date(r.lastUpdated).toLocaleDateString() : 'No records yet'}</td>
                                <td>{r.recordedBy || '-'}</td>
                                <td>
                                    <Link className="btn btn-primary" to={`/${role}/patients/${r.patientId}/medical-history`}>
                                        View
                                    </Link>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>

                    {records.length === 0 && (
                        <p style={{ color: 'var(--color-text-secondary)', marginTop: '12px' }}>No patients found.</p>
                    )}
                </div>
            )}
        </Layout>
    );
}

export default MedicalRecordsList;