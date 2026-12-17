import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import ErrorMessage from '../../../common/components/ErrorMessage';
import Badge from '../../../common/components/Badge';
import { createConsultation, getConsultations, updateConsultation, archiveConsultation } from '../api/patientApi';
import { getTabsForRole } from '../../../common/utils/roleTabs';

const today = new Date().toISOString().split('T')[0];

const emptyForm = {
    consultationDate: today, doctorName: '', clinicalObservations: '',
    diagnosis: '', treatmentNotes: '', treatmentPlan: '',
};

function ConsultationRecords({ role }) {
    const { patientId } = useParams();
    const location = useLocation();
    const [records, setRecords] = useState([]);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [showArchived, setShowArchived] = useState(false);

    useEffect(() => {
        fetchRecords();
    }, [patientId]);

    const fetchRecords = async () => {
        try {
            const res = await getConsultations(patientId);
            setRecords(res.data.data);
        } catch (err) {
            setError('Failed to load consultation records');
        }
    };

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const openNewForm = () => {
        setForm(emptyForm);
        setEditingId(null);
        setShowForm(true);
    };

    const openEditForm = (record) => {
        setForm({
            consultationDate: record.consultationDate,
            doctorName: record.doctorName,
            clinicalObservations: record.clinicalObservations || '',
            diagnosis: record.diagnosis || '',
            treatmentNotes: record.treatmentNotes || '',
            treatmentPlan: record.treatmentPlan || '',
        });
        setEditingId(record.id);
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await updateConsultation(patientId, editingId, form);
            } else {
                await createConsultation(patientId, form);
            }
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(false);
            fetchRecords();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save consultation record');
        }
    };

    const handleArchive = async (recordId) => {
        if (!window.confirm('Archive this consultation record? It will be hidden from the main list but retained for history.')) return;
        try {
            await archiveConsultation(patientId, recordId);
            fetchRecords();
        } catch (err) {
            setError('Failed to archive record');
        }
    };

    const tabs = getTabsForRole(role, patientId);
    const visibleRecords = records.filter((r) => (showArchived ? r.isArchived : !r.isArchived));

    return (
        <Layout pageTitle="Consultation Records" role={role}>
            <Link to={`/${role}/patients`} style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>&lt; Back to Patients</Link>

            <div className="tabs" style={{ marginTop: '10px' }}>
                {tabs.map((t) => (
                    <Link key={t.path} to={t.path} className={`tab-item ${location.pathname === t.path ? 'active' : ''}`}>
                        {t.label}
                    </Link>
                ))}
            </div>

            <div className="form-header">
                <h2>Consultation Records</h2>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="btn btn-secondary" onClick={() => setShowArchived(!showArchived)}>
                        {showArchived ? 'Show Active' : 'Show Archived'}
                    </button>
                    {!showArchived && (
                        <button className="btn btn-primary" onClick={openNewForm}>+ New Consultation</button>
                    )}
                </div>
            </div>

            <ErrorMessage message={error} />

            {showForm && (
                <div className="card" style={{ marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '14px', marginBottom: '12px' }}>{editingId ? 'Edit Consultation' : 'New Consultation'}</h3>
                    <form onSubmit={handleSubmit}>
                        <div className="form-grid">
                            <div className="form-group">
                                <label>Consultation Date</label>
                                <input
                                    className="input"
                                    type="date"
                                    name="consultationDate"
                                    value={form.consultationDate}
                                    onChange={handleChange}
                                    min={today}
                                    max={today}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Doctor</label>
                                <input className="input" name="doctorName" value={form.doctorName} onChange={handleChange} placeholder="Doctor name" required />
                            </div>
                        </div>
                        <div className="form-group" style={{ marginTop: '10px' }}>
                            <label>Clinical Observations</label>
                            <input className="input" name="clinicalObservations" value={form.clinicalObservations} onChange={handleChange} />
                        </div>
                        <div className="form-group" style={{ marginTop: '10px' }}>
                            <label>Diagnosis</label>
                            <input className="input" name="diagnosis" value={form.diagnosis} onChange={handleChange} />
                        </div>
                        <div className="form-group" style={{ marginTop: '10px' }}>
                            <label>Treatment Notes</label>
                            <input className="input" name="treatmentNotes" value={form.treatmentNotes} onChange={handleChange} />
                        </div>
                        <div className="form-group" style={{ marginTop: '10px' }}>
                            <label>Treatment Plan</label>
                            <input className="input" name="treatmentPlan" value={form.treatmentPlan} onChange={handleChange} />
                        </div>
                        <div className="form-actions">
                            <button className="btn btn-secondary" type="button" onClick={() => setShowForm(false)}>Cancel</button>
                            <button className="btn btn-primary" type="submit">{editingId ? 'Save Changes' : 'Save Consultation Record'}</button>
                        </div>
                    </form>
                </div>
            )}

            {visibleRecords.length === 0 && (
                <p style={{ color: 'var(--color-text-secondary)' }}>
                    {showArchived ? 'No archived records.' : 'No consultation records yet.'}
                </p>
            )}

            {visibleRecords.map((r) => (
                <div className="card" key={r.id} style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <strong style={{ fontSize: '13px' }}>{r.consultationDate}</strong>
                            {r.isArchived && <Badge text="Archived" type="warning" />}
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>{r.doctorName}</span>
                    </div>
                    {r.clinicalObservations && <p style={{ fontSize: '13px', marginBottom: '4px' }}><strong>Observations:</strong> {r.clinicalObservations}</p>}
                    {r.diagnosis && <p style={{ fontSize: '13px', marginBottom: '4px' }}><strong>Diagnosis:</strong> {r.diagnosis}</p>}
                    {r.treatmentNotes && <p style={{ fontSize: '13px', marginBottom: '4px' }}><strong>Treatment Notes:</strong> {r.treatmentNotes}</p>}
                    {r.treatmentPlan && <p style={{ fontSize: '13px', marginBottom: '10px' }}><strong>Treatment Plan:</strong> {r.treatmentPlan}</p>}

                    {!r.isArchived && (
                        <div style={{ display: 'flex', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--color-border)' }}>
                            <button className="btn btn-secondary" onClick={() => openEditForm(r)}>Edit</button>
                            <button className="btn btn-secondary" onClick={() => handleArchive(r.id)}>Archive</button>
                        </div>
                    )}
                </div>
            ))}
        </Layout>
    );
}

export default ConsultationRecords;