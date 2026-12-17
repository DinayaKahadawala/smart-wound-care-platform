import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Avatar from '../../../common/components/Avatar';
import Badge from '../../../common/components/Badge';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { getAllConsentsList, updateConsentType } from '../api/patientApi';

const CONSENT_TYPES = ['TREATMENT', 'PHOTOGRAPHY', 'DATA_USE', 'REFERRAL'];

function ConsentFormsList({ role = 'nurse' }) {
    const [consents, setConsents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editType, setEditType] = useState('');

    useEffect(() => {
        fetchConsents();
    }, []);

    const fetchConsents = async () => {
        setLoading(true);
        try {
            const res = await getAllConsentsList();
            setConsents(res.data.data);
        } catch (err) {
            setError('Failed to load consent forms');
        } finally {
            setLoading(false);
        }
    };

    const openEdit = (consent) => {
        setEditingId(consent.id);
        setEditType(consent.consentType);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditType('');
    };

    const saveEdit = async (consentId) => {
        try {
            await updateConsentType(consentId, editType);
            setEditingId(null);
            fetchConsents();
        } catch (err) {
            setError('Failed to update consent type');
        }
    };

    return (
        <Layout pageTitle="Consent Forms" role={role}>
            <h2 style={{ marginBottom: '16px' }}>Consent Forms</h2>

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
                        {consents.map((c) => {
                            const isEditing = editingId === c.id;
                            return (
                                <tr key={c.id}>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <Avatar name={c.patientName} size={28} />
                                            <span>{c.patientName}</span>
                                        </div>
                                    </td>
                                    <td>
                                        {isEditing ? (
                                            <select
                                                className="input"
                                                style={{ padding: '4px 8px', fontSize: '12px' }}
                                                value={editType}
                                                onChange={(e) => setEditType(e.target.value)}
                                            >
                                                {CONSENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                            </select>
                                        ) : (
                                            c.consentType
                                        )}
                                    </td>
                                    <td>{c.witnessedBy || '-'}</td>
                                    <td><Badge text={c.status} type={c.status === 'ACTIVE' ? 'success' : 'danger'} /></td>
                                    <td>{new Date(c.signedAt).toLocaleDateString()}</td>
                                    <td>
                                        {c.status === 'ACTIVE' && (
                                            isEditing ? (
                                                <div style={{ display: 'flex', gap: '4px' }}>
                                                    <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => saveEdit(c.id)}>Save</button>
                                                    <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={cancelEdit}>Cancel</button>
                                                </div>
                                            ) : (
                                                <button className="btn btn-secondary" onClick={() => openEdit(c)}>Edit</button>
                                            )
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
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

export default ConsentFormsList;