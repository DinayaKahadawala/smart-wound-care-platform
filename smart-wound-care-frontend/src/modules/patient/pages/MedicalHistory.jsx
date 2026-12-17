import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { addMedicalHistory, getMedicalHistory } from '../api/patientApi';
import { getTabsForRole } from '../../../common/utils/roleTabs';


const FIELDS = [
    { key: 'bloodType', label: 'Blood Type' },
    { key: 'chronicDiseases', label: 'Chronic Illnesses / Existing Conditions' },
    { key: 'allergies', label: 'Known Allergies', danger: true },
    { key: 'currentMedications', label: 'Current Medications' },
    { key: 'previousSurgeries', label: 'Previous Major Surgeries' },
    { key: 'familyHistory', label: 'Family Medical History' },
    { key: 'otherNotes', label: 'Other Medical History / Notes' },
];

function MedicalHistory({ role }) {
    const { patientId } = useParams();
    const location = useLocation();
    const [latest, setLatest] = useState(null);
    const [error, setError] = useState('');
    const [modalField, setModalField] = useState(null);
    const [inputValue, setInputValue] = useState('');

    const canEdit = role === 'receptionist';

    useEffect(() => {
        fetchHistory();
    }, [patientId]);

    const fetchHistory = async () => {
        try {
            const res = await getMedicalHistory(patientId);
            if (res.data.data.length > 0) {
                setLatest(res.data.data[0]);
            }
        } catch (err) {
            setError('Failed to load medical history');
        }
    };

    const openModal = (fieldKey) => {
        setModalField(fieldKey);
        setInputValue('');
    };

    const handleAddEntry = async () => {
        if (!inputValue.trim()) return;

        const existingValue = latest ? latest[modalField] : '';
        const newValue = existingValue ? `${existingValue}, ${inputValue}` : inputValue;

        const payload = {
            bloodType: latest?.bloodType || '',
            chronicDiseases: latest?.chronicDiseases || '',
            allergies: latest?.allergies || '',
            currentMedications: latest?.currentMedications || '',
            previousSurgeries: latest?.previousSurgeries || '',
            familyHistory: latest?.familyHistory || '',
            otherNotes: latest?.otherNotes || '',
            recordedBy: 'Receptionist',
            [modalField]: newValue,
        };

        try {
            await addMedicalHistory(patientId, payload);
            setModalField(null);
            fetchHistory();
        } catch (err) {
            setError('Failed to save entry');
        }
    };

    const handleRemoveTag = async (fieldKey, tagToRemove) => {
        const currentValue = latest[fieldKey] || '';
        const remaining = currentValue
            .split(',')
            .map((v) => v.trim())
            .filter((v) => v !== tagToRemove.trim())
            .join(', ');

        const payload = {
            bloodType: latest?.bloodType || '',
            chronicDiseases: latest?.chronicDiseases || '',
            allergies: latest?.allergies || '',
            currentMedications: latest?.currentMedications || '',
            previousSurgeries: latest?.previousSurgeries || '',
            familyHistory: latest?.familyHistory || '',
            otherNotes: latest?.otherNotes || '',
            recordedBy: 'Receptionist',
            [fieldKey]: remaining,
        };

        try {
            await addMedicalHistory(patientId, payload);
            fetchHistory();
        } catch (err) {
            setError('Failed to remove entry');
        }
    };

    const renderValue = (value, isDanger, fieldKey) => {
        if (!value) return <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)' }}>Not recorded.</p>;
        return value.split(',').map((item, i) => (
            <div key={i} className={`tag-pill ${isDanger ? 'danger' : ''}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{item.trim()}</span>
                {canEdit && (
                    <button
                        type="button"
                        onClick={() => handleRemoveTag(fieldKey, item)}
                        title="Remove"
                        style={{
                            width: 24, height: 24, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            border: '1px solid transparent', borderRadius: 'var(--radius-sm)', background: 'transparent',
                            color: 'var(--color-text-tertiary)', cursor: 'pointer', transition: 'var(--transition)', flexShrink: 0,
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-danger-bg)'; e.currentTarget.style.color = 'var(--color-danger)'; e.currentTarget.style.borderColor = '#FECACA'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-text-tertiary)'; e.currentTarget.style.borderColor = 'transparent'; }}
                    >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18" /><path d="M6 6l12 12" /></svg>
                    </button>
                )}
            </div>
        ));
    };

    const tabs = getTabsForRole(role, patientId);
    const modalLabel = FIELDS.find((f) => f.key === modalField)?.label;

    return (
        <Layout pageTitle="Medical History" role={role}>
            <Link
                to={`/${role}/patients`}
                className="btn btn-secondary btn-sm"
                style={{ marginBottom: '16px', backgroundColor: '#E1EDFB', borderColor: '#9CC0EA', color: 'var(--color-primary-dark)' }}
            >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5" />
                    <path d="M12 19l-7-7 7-7" />
                </svg>
                Back to Patients
            </Link>

            <div className="tabs">
                {tabs.map((t) => (
                    <Link key={t.path} to={t.path} className={`tab-item ${location.pathname === t.path ? 'active' : ''}`}>
                        {t.label}
                    </Link>
                ))}
            </div>

            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
                Patient-provided medical history details{!canEdit ? ' (view only)' : ''}.
            </p>

            <ErrorMessage message={error} />

            <div className="card-grid-2">
                {FIELDS.map((f) => (
                    <div className="card" key={f.key}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '14px', paddingBottom: '12px', borderBottom: '1px solid var(--color-border)' }}>
                            <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: f.danger ? 'var(--color-danger)' : 'var(--color-primary)' }} />
                                {f.label}
                            </h3>
                            {canEdit && (
                                <button className="btn btn-secondary btn-sm" onClick={() => openModal(f.key)}>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14" /><path d="M5 12h14" /></svg>
                                    Add
                                </button>
                            )}
                        </div>
                        {renderValue(latest?.[f.key], f.danger, f.key)}
                    </div>
                ))}
            </div>

            {latest && (
                <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: '16px' }}>
                    Last updated by {latest.recordedBy || 'Unknown'} on {new Date(latest.createdAt).toLocaleString()}
                </p>
            )}

            {modalField && (
                <div className="modal-overlay" onClick={() => setModalField(null)}>
                    <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                        <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', marginBottom: '12px' }}>Add: {modalLabel}</h3>
                        <input
                            className="input"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder="Enter details"
                            autoFocus
                        />
                        <div className="form-actions">
                            <button className="btn btn-secondary" onClick={() => setModalField(null)}>Cancel</button>
                            <button className="btn btn-primary" onClick={handleAddEntry}>Save</button>
                        </div>
                    </div>
                </div>
            )}
        </Layout>
    );
}

export default MedicalHistory;