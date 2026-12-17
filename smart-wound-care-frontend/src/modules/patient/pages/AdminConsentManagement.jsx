import { useState, useEffect } from 'react';
import Layout from '../../../common/components/Layout';
import Avatar from '../../../common/components/Avatar';
import Badge from '../../../common/components/Badge';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { getAllConsentsList, adminWithdrawConsent } from '../api/patientApi';

function AdminConsentManagement({ role = 'administrator' }) {
    const [consents, setConsents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchConsents();
    }, []);

    const fetchConsents = async () => {
        setLoading(true);
        try {
            const res = await getAllConsentsList();
            setConsents(res.data.data);
        } catch (err) {
            setError('Failed to load consent records');
        } finally {
            setLoading(false);
        }
    };

    const handleDeactivate = async (consentId) => {
        if (!window.confirm('Deactivate this consent record? It will be marked withdrawn but retained in history.')) return;
        try {
            await adminWithdrawConsent(consentId);
            fetchConsents();
        } catch (err) {
            setError('Failed to deactivate consent');
        }
    };

    return (
        <Layout pageTitle="Consent Records" role={role}>
            <h2 style={{ marginBottom: '16px' }}>Consent Records - Administration</h2>

            <ErrorMessage message={error} />
            {loading && <Loader />}

            {!loading && (
                <div className="card">
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Patient</th>
                            <th>Type</th>
                            <th>Witnessed By</th>
                            <th>Status</th>
                            <th>Signed At</th>
                            <th>Action</th>
                        </tr>
                        </thead>
                        <tbody>
                        {consents.map((c) => (
                            <tr key={c.id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Avatar name={c.patientName} size={28} />
                                        <span>{c.patientName}</span>
                                    </div>
                                </td>
                                <td>{c.consentType}</td>
                                <td>{c.witnessedBy || '-'}</td>
                                <td><Badge text={c.status} type={c.status === 'ACTIVE' ? 'success' : 'danger'} /></td>
                                <td>{new Date(c.signedAt).toLocaleDateString()}</td>
                                <td>
                                    {c.status === 'ACTIVE' && (
                                        <button className="btn btn-secondary" onClick={() => handleDeactivate(c.id)}>Deactivate</button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>

                    {consents.length === 0 && (
                        <p style={{ color: 'var(--color-text-secondary)', marginTop: '12px' }}>No consent records found.</p>
                    )}
                </div>
            )}
        </Layout>
    );
}

export default AdminConsentManagement;