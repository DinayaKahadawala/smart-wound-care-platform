import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Avatar from '../../../common/components/Avatar';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { getPatientById, updatePatient, getFollowUps } from '../api/patientApi';
import { getTabsForRole } from '../../../common/utils/roleTabs';
import { isValidPhoneComplete, isValidNameInput, isValidPhoneInput } from '../../../common/utils/validators';

const LABEL = {
    fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', letterSpacing: '0.04em',
    textTransform: 'uppercase', color: 'var(--color-text-tertiary)', marginBottom: '4px',
};
const VALUE = { fontSize: 'var(--font-size-base)', color: 'var(--color-text-primary)', fontWeight: 'var(--font-weight-medium)' };

const Field = ({ label, children }) => (
    <div>
        <div style={LABEL}>{label}</div>
        <div style={VALUE}>{children}</div>
    </div>
);

const chip = {
    display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '3px 10px',
    borderRadius: 'var(--radius-md)', background: 'var(--color-bg)', border: '1px solid var(--color-border)',
    fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', fontWeight: 'var(--font-weight-medium)',
};

function PatientProfile({ role }) {
    const { patientId } = useParams();
    const location = useLocation();
    const [patient, setPatient] = useState(null);
    const [followUps, setFollowUps] = useState([]);
    const [editMode, setEditMode] = useState(false);
    const [form, setForm] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    useEffect(() => {
        fetchData();
    }, [patientId]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await getPatientById(patientId);
            setPatient(res.data.data);
            setForm(res.data.data);
            const fu = await getFollowUps(patientId);
            setFollowUps(fu.data.data.slice(0, 3));
        } catch (err) {
            setError('Failed to load patient profile');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        if (name === 'emergencyContactName' && !isValidNameInput(value)) return;
        if ((name === 'contactNumber' || name === 'emergencyContactNumber') && !isValidPhoneInput(value)) return;

        setForm({ ...form, [name]: value });
        if (fieldErrors[name]) setFieldErrors({ ...fieldErrors, [name]: '' });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();

        const errors = {};
        if (form.contactNumber && !isValidPhoneComplete(form.contactNumber)) {
            errors.contactNumber = 'Enter a valid mobile number';
        }
        if (form.emergencyContactNumber && !isValidPhoneComplete(form.emergencyContactNumber)) {
            errors.emergencyContactNumber = 'Enter a valid mobile number';
        }
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            setError('Please correct the highlighted fields');
            return;
        }
        setFieldErrors({});

        try {
            const res = await updatePatient(patientId, form);
            setPatient(res.data.data);
            setSuccess('Profile updated successfully');
            setEditMode(false);
        } catch (err) {
            setError('Failed to update profile');
        }
    };

    if (loading) return <Layout pageTitle="Patient Profile" role={role}><Loader /></Layout>;
    if (!patient) return <Layout pageTitle="Patient Profile" role={role}><ErrorMessage message={error || 'Patient not found'} /></Layout>;

    const fullName = `${patient.firstName} ${patient.lastName}`;
    const age = patient.dateOfBirth
        ? new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()
        : '-';

    const tabs = getTabsForRole(role, patientId);

    return (
        <Layout pageTitle="Patient Profile" role={role}>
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

            <div className="patient-header" style={{
                marginTop: 0, backgroundImage: 'linear-gradient(90deg, #FFFFFF 0%, #F4F8FD 100%)', borderLeft: '4px solid var(--color-primary)',
            }}>
                <div className="patient-header-info">
                    <Avatar name={fullName} size={64} />
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-bold)', lineHeight: 1.2 }}>{fullName}</h2>
                            <span className="badge badge-info">#{patient.patientId}</span>
                            {patient.diabeticStatus && <span className="badge badge-warning">Diabetic</span>}
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                            <span style={chip}>{age} yrs / {patient.gender || '-'}</span>
                            <span style={chip}>
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                                {patient.contactNumber || '-'}
                            </span>
                        </div>
                    </div>
                </div>
                {role === 'receptionist' && (
                    <button className={`btn ${editMode ? 'btn-secondary' : 'btn-primary'}`} onClick={() => setEditMode(!editMode)}>
                        {!editMode && (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
                        )}
                        {editMode ? 'Cancel' : 'Edit Profile'}
                    </button>
                )}
            </div>

            <div className="tabs">
                {tabs.map((t) => (
                    <Link
                        key={t.path}
                        to={t.path}
                        className={`tab-item ${location.pathname === t.path ? 'active' : ''}`}
                    >
                        {t.label}
                    </Link>
                ))}
            </div>

            <ErrorMessage message={error} />
            {success && (
                <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'var(--color-success-bg)', color: 'var(--color-success)', border: '1px solid #BBF7D0', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
                    {success}
                </div>
            )}

            {editMode ? (
                <div className="card" style={{ maxWidth: '600px' }}>
                    <form onSubmit={handleUpdate}>
                        <div className="form-grid">
                            <div className="form-group">
                                <label>Mobile Number</label>
                                <input className="input" name="contactNumber" value={form.contactNumber || ''} onChange={handleChange} />
                                {fieldErrors.contactNumber && <span style={{ fontSize: '12px', color: 'var(--color-danger)' }}>{fieldErrors.contactNumber}</span>}
                            </div>
                            <div className="form-group">
                                <label>Diabetic</label>
                                <select
                                    className="input"
                                    name="diabeticStatus"
                                    value={form.diabeticStatus ? 'true' : 'false'}
                                    onChange={(e) => setForm({ ...form, diabeticStatus: e.target.value === 'true' })}
                                >
                                    <option value="false">No</option>
                                    <option value="true">Yes</option>
                                </select>
                            </div>
                            <div className="form-group" style={{ gridColumn: 'span 2' }}>
                                <label>Address</label>
                                <input className="input" name="address" value={form.address || ''} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Emergency Contact Name</label>
                                <input className="input" name="emergencyContactName" value={form.emergencyContactName || ''} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Emergency Contact Number</label>
                                <input className="input" name="emergencyContactNumber" value={form.emergencyContactNumber || ''} onChange={handleChange} />
                                {fieldErrors.emergencyContactNumber && <span style={{ fontSize: '12px', color: 'var(--color-danger)' }}>{fieldErrors.emergencyContactNumber}</span>}
                            </div>
                            <div className="form-group">
                                <label>Relationship to Patient</label>
                                <input className="input" name="emergencyContactRelation" value={form.emergencyContactRelation || ''} onChange={handleChange} placeholder="e.g. Spouse, Son, Daughter" />
                            </div>
                        </div>
                        <div className="form-actions">
                            <button className="btn btn-secondary" type="button" onClick={() => setEditMode(false)}>Cancel</button>
                            <button className="btn btn-primary" type="submit">Save Changes</button>
                        </div>
                    </form>
                </div>
            ) : (
                <div className="card-grid-2">
                    <div className="card" style={role === 'doctor' ? undefined : { gridColumn: '1 / -1' }}>
                        <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--color-border)' }}>
                            Personal Details
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px 24px' }}>
                            <Field label="Address">{patient.address || '-'}</Field>
                            <Field label="Diabetic">
                                <span className={`badge ${patient.diabeticStatus ? 'badge-warning' : 'badge-neutral'}`}>{patient.diabeticStatus ? 'Yes' : 'No'}</span>
                            </Field>
                            <Field label="Emergency Contact">
                                {patient.emergencyContactName || '-'}
                                {patient.emergencyContactRelation ? ` (${patient.emergencyContactRelation})` : ''}
                                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', fontWeight: 'var(--font-weight-normal)', marginTop: '2px' }}>
                                    {patient.emergencyContactNumber || '-'}
                                </div>
                            </Field>
                        </div>
                    </div>

                    {role === 'doctor' && (
                        <div className="card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px solid var(--color-border)' }}>
                                <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-semibold)' }}>Upcoming Follow-ups</h3>
                                <Link to={`/doctor/patients/${patientId}/follow-ups`} className="btn btn-secondary btn-sm">View All</Link>
                            </div>
                            {followUps.length === 0 && <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>No follow-ups recorded.</p>}
                            {followUps.map((f) => (
                                <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--color-border)' }}>
                                    <div>
                                        <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>{f.reason}</div>
                                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>{f.status}</div>
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>{f.dueDate}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </Layout>
    );
}

export default PatientProfile;