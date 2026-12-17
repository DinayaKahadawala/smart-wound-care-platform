import { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { registerPatient, checkDuplicate, addMedicalHistory } from '../api/patientApi';
import {
    isValidNameInput,
    isValidPhoneInput,
    isValidNicInput,
    isValidNicComplete,
    isValidPhoneComplete,
} from '../../../common/utils/validators';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];
const COMMON_CHRONIC = ['Diabetes Type 1', 'Diabetes Type 2', 'Hypertension', 'Asthma', 'Heart Disease', 'Kidney Disease', 'Other'];
const COMMON_ALLERGIES = ['Penicillin', 'Sulfa Drugs', 'Latex', 'Aspirin', 'Peanuts', 'None Known', 'Other'];

function RegisterPatient({ role = 'receptionist' }) {
    const [form, setForm] = useState({
        firstName: '', lastName: '', nic: '', dateOfBirth: '', gender: '', address: '',
        contactNumber: '', diabeticStatus: false,
        emergencyContactName: '', emergencyContactNumber: '', emergencyContactRelation: '',
    });

    const [medHistory, setMedHistory] = useState({
        bloodType: '', chronicDiseases: '', chronicOther: '', allergies: '', allergyOther: '',
        currentMedications: '', previousSurgeries: '', familyHistory: '', otherNotes: '',
    });

    const [showMedHistory, setShowMedHistory] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [duplicateMatch, setDuplicateMatch] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});
    const [formatHints, setFormatHints] = useState({});

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        if (type === 'checkbox') {
            setForm({ ...form, [name]: checked });
            return;
        }

        if (name === 'firstName' || name === 'lastName' || name === 'emergencyContactName' || name === 'emergencyContactRelation') {
            if (!isValidNameInput(value)) {
                setFormatHints({ ...formatHints, [name]: 'Letters only' });
                return;
            }
            setFormatHints({ ...formatHints, [name]: '' });
        }

        if (name === 'contactNumber' || name === 'emergencyContactNumber') {
            if (!isValidPhoneInput(value) || value.length > 10) {
                setFormatHints({ ...formatHints, [name]: 'Numbers only, 10 digits' });
                return;
            }
            setFormatHints({ ...formatHints, [name]: '' });
        }

        if (name === 'nic') {
            // Old NICs end in a letter (e.g. 791234567V): store it upper-case.
            const nicValue = value.toUpperCase();
            if (!isValidNicInput(nicValue)) {
                setFormatHints({ ...formatHints, [name]: 'Enter 12 digits, or 9 digits followed by V' });
                return;
            }
            setFormatHints({ ...formatHints, [name]: '' });
            setForm({ ...form, nic: nicValue });
            if (fieldErrors.nic) setFieldErrors({ ...fieldErrors, nic: '' });
            return;
        }

        setForm({ ...form, [name]: value });

        if (fieldErrors[name]) {
            setFieldErrors({ ...fieldErrors, [name]: '' });
        }
    };

    const handleMedChange = (e) => {
        const { name, value } = e.target;
        setMedHistory({ ...medHistory, [name]: value });
    };

    const handleDuplicateCheck = async (fieldValue) => {
        if (!fieldValue || fieldValue.length < 4) {
            setDuplicateMatch(null);
            return;
        }
        try {
            const res = await checkDuplicate(fieldValue);
            setDuplicateMatch(res.data.data.length > 0 ? res.data.data[0] : null);
        } catch (err) {
            setDuplicateMatch(null);
        }
    };

    const validateForm = () => {
        const errors = {};

        if (!form.firstName.trim()) errors.firstName = 'First name is required';
        if (!form.lastName.trim()) errors.lastName = 'Last name is required';

        if (!form.nic.trim()) {
            errors.nic = 'NIC is required';
        } else if (!isValidNicComplete(form.nic)) {
            errors.nic = 'Enter a 12-digit NIC, or 9 digits followed by V';
        }

        if (!form.contactNumber.trim()) {
            errors.contactNumber = 'Mobile number is required';
        } else if (!isValidPhoneComplete(form.contactNumber)) {
            errors.contactNumber = 'Mobile number must be exactly 10 digits';
        }

        if (form.emergencyContactNumber && !isValidPhoneComplete(form.emergencyContactNumber)) {
            errors.emergencyContactNumber = 'Mobile number must be exactly 10 digits';
        }

        return errors;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        const errors = validateForm();
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            setError('Please correct the highlighted fields');
            return;
        }
        setFieldErrors({});

        try {
            const res = await registerPatient(form);
            const newPatientId = res.data.data.patientId;

            const chronicFinal = medHistory.chronicDiseases === 'Other' ? medHistory.chronicOther : medHistory.chronicDiseases;
            const allergyFinal = medHistory.allergies === 'Other' ? medHistory.allergyOther : medHistory.allergies;

            const hasMedHistory = medHistory.bloodType || chronicFinal || allergyFinal ||
                medHistory.currentMedications || medHistory.previousSurgeries ||
                medHistory.familyHistory || medHistory.otherNotes;

            if (hasMedHistory) {
                await addMedicalHistory(newPatientId, {
                    bloodType: medHistory.bloodType,
                    chronicDiseases: chronicFinal,
                    allergies: allergyFinal,
                    currentMedications: medHistory.currentMedications,
                    previousSurgeries: medHistory.previousSurgeries,
                    familyHistory: medHistory.familyHistory,
                    otherNotes: medHistory.otherNotes,
                    recordedBy: 'Receptionist',
                });
            }

            const accessCode = res.data.data.portalAccessCode;
            setSuccess(`Patient registered successfully. ID: ${newPatientId}. Patient Portal Access Code: ${accessCode} (give this to the patient to activate their portal login)`);
            setForm({
                firstName: '', lastName: '', nic: '', dateOfBirth: '', gender: '', address: '',
                contactNumber: '', diabeticStatus: false,
                emergencyContactName: '', emergencyContactNumber: '', emergencyContactRelation: '',
            });
            setMedHistory({
                bloodType: '', chronicDiseases: '', chronicOther: '', allergies: '', allergyOther: '',
                currentMedications: '', previousSurgeries: '', familyHistory: '', otherNotes: '',
            });
            setDuplicateMatch(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to register patient');
        }
    };

    const grid3 = { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--spacing-md)' };
    const errorText = { fontSize: '12px', color: 'var(--color-danger)' };

    return (
        <Layout pageTitle="" role={role}>
            <div className="form-header">
                <h2>Register new patient</h2>
                <Link to="/receptionist/patients" className="btn btn-secondary">Search existing patient</Link>
            </div>

            <div className="card-wide">
                <div className="patient-id-preview">
                    PATIENT ID<span className="id-value">Auto-generated on save</span>
                </div>

                <form onSubmit={handleSubmit}>
                    <ErrorMessage message={error} />
                    {success && <p style={{ color: 'var(--color-success)', marginBottom: '12px' }}>{success}</p>}

                    <div className="form-section-title">Personal details</div>
                    <div style={grid3}>
                        <div className="form-group">
                            <label>First name</label>
                            <input className="input" name="firstName" placeholder="e.g. Johnathan" value={form.firstName} onChange={handleChange} required />
                            {formatHints.firstName && <span style={{ fontSize: '12px', color: 'var(--color-warning)' }}>{formatHints.firstName}</span>}
                            {fieldErrors.firstName && <span style={{ fontSize: '12px', color: 'var(--color-danger)' }}>{fieldErrors.firstName}</span>}
                        </div>
                        <div className="form-group">
                            <label>Last name</label>
                            <input className="input" name="lastName" placeholder="e.g. Doe" value={form.lastName} onChange={handleChange} required />
                            {formatHints.lastName && <span style={{ fontSize: '12px', color: 'var(--color-warning)' }}>{formatHints.lastName}</span>}
                            {fieldErrors.lastName && <span style={{ fontSize: '12px', color: 'var(--color-danger)' }}>{fieldErrors.lastName}</span>}
                        </div>
                        <div className="form-group">
                            <label>NIC / ID number <span style={{ color: 'var(--color-text-tertiary)', fontWeight: 400 }}>(12 digits, or 9 digits + V)</span></label>
                            <input
                                className="input"
                                name="nic"
                                placeholder="e.g. 200012345678 or 791234567V"
                                value={form.nic}
                                onChange={handleChange}
                                onBlur={(e) => handleDuplicateCheck(e.target.value)}
                                maxLength={12}
                                autoComplete="off"
                                required
                            />
                            {formatHints.nic && <span style={{ fontSize: '12px', color: 'var(--color-warning)' }}>{formatHints.nic}</span>}
                            {fieldErrors.nic && <span style={{ fontSize: '12px', color: 'var(--color-danger)' }}>{fieldErrors.nic}</span>}
                        </div>
                    </div>

                    <div style={{ ...grid3, marginTop: '10px' }}>
                        <div className="form-group">
                            <label>Date of birth</label>
                            <input className="input" type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={handleChange} />
                        </div>
                        <div className="form-group">
                            <label>Gender</label>
                            <select className="input" name="gender" value={form.gender} onChange={handleChange}>
                                <option value="">Select gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>&nbsp;</label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '38px' }}>
                                <input type="checkbox" name="diabeticStatus" checked={form.diabeticStatus} onChange={handleChange} />
                                Diabetic patient
                            </label>
                        </div>
                    </div>

                    <div className="form-section-title">Contact details</div>
                    <div style={grid3}>
                        <div className="form-group">
                            <label>Mobile number <span style={{ color: 'var(--color-text-tertiary)', fontWeight: 400 }}>(10 digits)</span></label>
                            <input
                                className="input"
                                name="contactNumber"
                                placeholder="e.g. 0771234567"
                                value={form.contactNumber}
                                onChange={handleChange}
                                onBlur={(e) => handleDuplicateCheck(e.target.value)}
                                maxLength={10}
                                required
                            />
                            {formatHints.contactNumber && <span style={{ fontSize: '12px', color: 'var(--color-warning)' }}>{formatHints.contactNumber}</span>}
                            {fieldErrors.contactNumber && <span style={{ fontSize: '12px', color: 'var(--color-danger)' }}>{fieldErrors.contactNumber}</span>}
                        </div>
                        <div className="form-group" style={{ gridColumn: 'span 2' }}>
                            <label>Residential address</label>
                            <input className="input" name="address" placeholder="Street name, city, zip code" value={form.address} onChange={handleChange} />
                        </div>
                    </div>

                    <div className="form-section-title">Emergency contact</div>
                    <div style={grid3}>
                        <div className="form-group">
                            <label>Contact person name</label>
                            <input className="input" name="emergencyContactName" placeholder="Full name" value={form.emergencyContactName} onChange={handleChange} />
                            {formatHints.emergencyContactName && <span style={{ fontSize: '12px', color: 'var(--color-warning)' }}>{formatHints.emergencyContactName}</span>}
                        </div>
                        <div className="form-group">
                            <label>Contact person mobile number <span style={{ color: 'var(--color-text-tertiary)', fontWeight: 400 }}>(10 digits)</span></label>
                            <input
                                className="input"
                                name="emergencyContactNumber"
                                placeholder="e.g. 0771234567"
                                value={form.emergencyContactNumber}
                                onChange={handleChange}
                                maxLength={10}
                            />
                            {formatHints.emergencyContactNumber && <span style={{ fontSize: '12px', color: 'var(--color-warning)' }}>{formatHints.emergencyContactNumber}</span>}
                            {fieldErrors.emergencyContactNumber && <span style={{ fontSize: '12px', color: 'var(--color-danger)' }}>{fieldErrors.emergencyContactNumber}</span>}
                        </div>
                        <div className="form-group">
                            <label>Relationship to patient</label>
                            <input className="input" name="emergencyContactRelation" placeholder="e.g. Spouse, Son" value={form.emergencyContactRelation} onChange={handleChange} />
                            {formatHints.emergencyContactRelation && <span style={{ fontSize: '12px', color: 'var(--color-warning)' }}>{formatHints.emergencyContactRelation}</span>}
                        </div>
                    </div>

                    <div
                        className="form-section-title"
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                        onClick={() => setShowMedHistory(!showMedHistory)}
                    >
                        <span>Medical history (patient-provided, optional)</span>
                        <span style={{ fontSize: '11px', color: 'var(--color-primary)' }}>{showMedHistory ? 'Hide' : 'Show'}</span>
                    </div>

                    {showMedHistory && (
                        <>
                            <div style={grid3}>
                                <div className="form-group">
                                    <label>Blood Type</label>
                                    <select className="input" name="bloodType" value={medHistory.bloodType} onChange={handleMedChange}>
                                        <option value="">Select</option>
                                        {BLOOD_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Chronic Illness</label>
                                    <select className="input" name="chronicDiseases" value={medHistory.chronicDiseases} onChange={handleMedChange}>
                                        <option value="">Select or type below</option>
                                        {COMMON_CHRONIC.map((c) => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Known Allergies</label>
                                    <select className="input" name="allergies" value={medHistory.allergies} onChange={handleMedChange}>
                                        <option value="">Select or type below</option>
                                        {COMMON_ALLERGIES.map((a) => <option key={a} value={a}>{a}</option>)}
                                    </select>
                                </div>
                            </div>

                            {(medHistory.chronicDiseases === 'Other' || medHistory.allergies === 'Other') && (
                                <div style={{ ...grid3, marginTop: '10px' }}>
                                    {medHistory.chronicDiseases === 'Other' && (
                                        <div className="form-group">
                                            <label>Specify chronic illness</label>
                                            <input className="input" name="chronicOther" placeholder="Type here" value={medHistory.chronicOther} onChange={handleMedChange} />
                                        </div>
                                    )}
                                    {medHistory.allergies === 'Other' && (
                                        <div className="form-group">
                                            <label>Specify allergy</label>
                                            <input className="input" name="allergyOther" placeholder="Type here" value={medHistory.allergyOther} onChange={handleMedChange} />
                                        </div>
                                    )}
                                </div>
                            )}

                            <div style={{ ...grid3, marginTop: '10px' }}>
                                <div className="form-group">
                                    <label>Current Medications</label>
                                    <input className="input" name="currentMedications" placeholder="e.g. Metformin" value={medHistory.currentMedications} onChange={handleMedChange} />
                                </div>
                                <div className="form-group">
                                    <label>Previous Major Surgeries</label>
                                    <input className="input" name="previousSurgeries" placeholder="Optional" value={medHistory.previousSurgeries} onChange={handleMedChange} />
                                </div>
                                <div className="form-group">
                                    <label>Family Medical History</label>
                                    <input className="input" name="familyHistory" placeholder="Optional" value={medHistory.familyHistory} onChange={handleMedChange} />
                                </div>
                            </div>

                            <div className="form-group" style={{ marginTop: '10px' }}>
                                <label>Other Notes</label>
                                <input className="input" name="otherNotes" placeholder="Optional" value={medHistory.otherNotes} onChange={handleMedChange} />
                            </div>
                        </>
                    )}

                    {duplicateMatch && (
                        <div className="duplicate-banner">
                            <span>Existing patient found - {duplicateMatch.firstName} {duplicateMatch.lastName} ({duplicateMatch.patientId})</span>
                            <Link to={`/receptionist/patients/${duplicateMatch.patientId}`}>View record</Link>
                        </div>
                    )}

                    <div className="form-actions">
                        <Link to="/receptionist/patients" className="btn btn-secondary">Cancel</Link>
                        <button className="btn btn-primary" type="submit">Register patient</button>
                    </div>
                </form>
            </div>
        </Layout>
    );
}

export default RegisterPatient;