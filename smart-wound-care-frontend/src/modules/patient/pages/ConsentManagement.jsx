import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Badge from '../../../common/components/Badge';
import ErrorMessage from '../../../common/components/ErrorMessage';
import axiosInstance from '../../../common/api/axiosInstance';
import { createConsent, getConsents } from '../api/patientApi';
import { getTabsForRole } from '../../../common/utils/roleTabs';

const CONSENT_TYPES = ['TREATMENT', 'PHOTOGRAPHY', 'DATA_USE', 'REFERRAL'];

function ConsentManagement({ role }) {
    const { patientId } = useParams();
    const location = useLocation();
    const [consents, setConsents] = useState([]);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showHistory, setShowHistory] = useState(false);
    const [file, setFile] = useState(null);
    const [confirmed, setConfirmed] = useState(false);
    const [form, setForm] = useState({ consentType: 'TREATMENT', granted: true });

    const canCreate = role === 'nurse';
    const currentNurseName = 'Nurse (current session)';

    useEffect(() => {
        fetchConsents();
    }, [patientId]);

    const fetchConsents = async () => {
        try {
            const res = await getConsents(patientId);
            setConsents(res.data.data);
        } catch (err) {
            setError('Failed to load consents');
        }
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!confirmed) {
            setError('Please confirm the consent form has been read and understood');
            return;
        }
        if (!file) {
            setError('Please upload the scanned signed consent form');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('file', file);
            const uploadRes = await axiosInstance.post(`/patients/${patientId}/consents/upload`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            const documentPath = uploadRes.data.data;

            await createConsent(patientId, {
                ...form,
                witnessedBy: currentNurseName,
                documentPath,
            });

            setForm({ consentType: 'TREATMENT', granted: true });
            setFile(null);
            setConfirmed(false);
            setSuccess('Consent form saved successfully.');
            fetchConsents();
        } catch (err) {
            setError('Failed to record consent');
        }
    };

    const tabs = getTabsForRole(role, patientId);

    return (
        <Layout pageTitle="Consent Form" role={role}>
            <Link to={`/${role}/patients`} style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>&lt; Back to Patients</Link>

            <div className="tabs" style={{ marginTop: '10px' }}>
                {tabs.map((t) => (
                    <Link key={t.path} to={t.path} className={`tab-item ${location.pathname === t.path ? 'active' : ''}`}>
                        {t.label}
                    </Link>
                ))}
            </div>

            <div className="form-header">
                <h2>Consent Form</h2>
                <button className="btn btn-secondary" onClick={() => setShowHistory(!showHistory)}>
                    {showHistory ? 'Hide History' : 'View History'}
                </button>
            </div>

            <ErrorMessage message={error} />
            {success && <p style={{ color: 'var(--color-success)', marginBottom: '12px', fontSize: '13px' }}>{success}</p>}

            {!showHistory ? (
                canCreate ? (
                    <div className="card" style={{ maxWidth: '650px' }}>
                        <form onSubmit={handleSubmit}>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Consent Type</label>
                                    <select className="input" name="consentType" value={form.consentType} onChange={handleChange}>
                                        {CONSENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Witnessed By</label>
                                    <input className="input" value={currentNurseName} disabled style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text-secondary)' }} />
                                </div>
                            </div>

                            <div className="form-group" style={{ margin: '14px 0' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--color-text-primary)' }}>
                                    <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                                    I confirm the patient has read and understood this consent form
                                </label>
                            </div>

                            <div className="form-group">
                                <label>Signed Consent Document</label>
                                <label className="upload-box" style={{ display: 'block', cursor: 'pointer' }}>
                                    {file ? file.name : 'Click to upload the scanned signed consent form (PDF or image)'}
                                    <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        style={{ display: 'none' }}
                                        onChange={(e) => setFile(e.target.files[0])}
                                    />
                                </label>
                            </div>

                            <label style={{ display: 'block', marginTop: '10px' }}>
                                <input type="checkbox" name="granted" checked={form.granted} onChange={handleChange} /> Consent Granted
                            </label>

                            <div className="form-actions">
                                <button className="btn btn-primary" type="submit">Save consent form</button>
                            </div>
                        </form>
                    </div>
                ) : (
                    <p style={{ color: 'var(--color-text-secondary)' }}>
                        Consent forms are managed by clinic nursing staff. Switch to "View History" to see existing records.
                    </p>
                )
            ) : (
                <table className="table">
                    <thead>
                    <tr>
                        <th>Type</th>
                        <th>Granted</th>
                        <th>Witnessed By</th>
                        <th>Document</th>
                        <th>Status</th>
                        <th>Signed At</th>
                    </tr>
                    </thead>
                    <tbody>
                    {consents.map((c) => {
                        let documentCell = '-';
                        if (c.documentPath) {
                            const fileUrl = "http://localhost:8080/" + c.documentPath;
                            documentCell = (
                                <a href={fileUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
                                    View document
                                </a>
                            );
                        }

                        return (
                            <tr key={c.id}>
                                <td>{c.consentType}</td>
                                <td>{c.granted ? 'Yes' : 'No'}</td>
                                <td>{c.witnessedBy || '-'}</td>
                                <td>{documentCell}</td>
                                <td><Badge text={c.status} type={c.status === 'ACTIVE' ? 'success' : 'danger'} /></td>
                                <td>{new Date(c.signedAt).toLocaleDateString()}</td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            )}

            {showHistory && consents.length === 0 && (
                <p style={{ color: 'var(--color-text-secondary)', marginTop: '12px' }}>No consent records yet.</p>
            )}
        </Layout>
    );
}

export default ConsentManagement;