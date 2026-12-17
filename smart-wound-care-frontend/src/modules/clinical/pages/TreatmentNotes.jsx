import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, Calendar, User, FileText, CheckCircle, Activity, ArrowLeft } from 'lucide-react';
import axios from 'axios';
import Layout from '../../../common/components/Layout';

const localNow = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

export default function TreatmentNotes() {
  const role = (localStorage.getItem('role') || 'doctor').toLowerCase();
  const { caseId } = useParams();
  const navigate = useNavigate();

  const [cases, setCases] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState(caseId || '');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [notes, setNotes] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [providers, setProviders] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    id: null,
    treatmentDate: localNow(),
    providerName: '',
    description: '',
    instructions: '',
    followUpRequired: 'No',
    nextAssessmentDate: '',
    followUpReason: '',
    followUpReminder: false
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // "Log Billable Treatment" — records a billing/analytics-facing
  // TreatmentRecord (type, duration, cost, outcome) for the active wound
  // case, separate from the free-text Treatment Note above. Doctor-only
  // (see backend TreatmentRecordController), since deciding the treatment
  // type and clinical outcome is a clinical judgment call — this is why
  // it lives here on the doctor's own Treatment Notes page rather than on
  // the Billing page, which Receptionist/Admin/Branch Manager use.
  const [isBillingFormOpen, setIsBillingFormOpen] = useState(false);
  const [loggingTreatment, setLoggingTreatment] = useState(false);
  const initialBillingForm = {
    treatmentType: 'Dressing Change',
    durationMinutes: '',
    cost: '',
    outcomeStatus: 'Improving',
    clinicalNotes: '',
  };
  const [billingForm, setBillingForm] = useState(initialBillingForm);

  const token = localStorage.getItem('token');
  const doctorId = localStorage.getItem('staffId');
  const doctorName = localStorage.getItem('username');

  useEffect(() => {
    // Load cases for dropdown
    const fetchData = async () => {
      try {
        const [casesRes, patientsRes] = await Promise.allSettled([
          axios.get('http://localhost:8080/api/wound-cases', { headers: { Authorization: `Bearer ${token}` } }),
          axios.get('http://localhost:8080/api/patients', { headers: { Authorization: `Bearer ${token}` } })
        ]);

        try {
          const provRes = await axios.get('http://localhost:8080/api/wound-cases/providers', { headers: { Authorization: `Bearer ${token}` } });
          setProviders(provRes.data || []);
        } catch (e) {
          console.error('Failed to load providers', e);
        }

        let loadedCases = [];
        let loadedPatients = [];

        if (casesRes.status === 'fulfilled') {
          loadedCases = casesRes.value.data;
          setCases(loadedCases);
        }
        if (patientsRes.status === 'fulfilled') {
          loadedPatients = patientsRes.value.data.data;
          setPatients(loadedPatients);
        }

        if (loadedCases.length > 0 && loadedPatients.length > 0) {
          let initialCaseId = selectedCaseId ? parseInt(selectedCaseId, 10) : loadedCases[0].id;
          const initialCase = loadedCases.find(c => c.id === initialCaseId);
          if (initialCase) {
            setSelectedPatientId(initialCase.patientId);
            setSelectedCaseId(initialCase.id.toString());
          }
        }
      } catch (err) {
        console.error('Failed to load data:', err);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedCaseId) {
      fetchNotes();
    }
  }, [selectedCaseId]);

  const handlePatientChange = (e) => {
    const patId = e.target.value;
    setSelectedPatientId(patId);

    // Auto-select the first wound case for this new patient
    const firstCaseForPat = cases.find(c => c.patientId === patId);
    if (firstCaseForPat) {
      setSelectedCaseId(firstCaseForPat.id.toString());
    } else {
      setSelectedCaseId(''); // No cases for this patient
      setNotes([]); // Clear notes
    }
  };

  const fetchNotes = async () => {
    if (!selectedCaseId) return;
    try {
      // 1. Fetch all assessments for this wound case
      const assmtRes = await axios.get(`http://localhost:8080/api/assessments/wound/${selectedCaseId}`, { headers: { Authorization: `Bearer ${token}` } });
      const assessments = assmtRes.data || [];
      setAssessments(assessments);

      // 2. Fetch treatments for each assessment
      let allNotes = [];
      for (const assmt of assessments) {
        try {
          const notesRes = await axios.get(`http://localhost:8080/api/treatments/assessment/${assmt.id}`, { headers: { Authorization: `Bearer ${token}` } });
          if (notesRes.data) {
            allNotes = [...allNotes, ...notesRes.data];
          }
        } catch(e) {
          console.error("Error fetching notes for assessment", assmt.id);
        }
      }

      // Sort by date descending
      allNotes.sort((a, b) => new Date(b.treatmentDate) - new Date(a.treatmentDate));
      setNotes(allNotes);
    } catch (err) {
      console.error('Failed to load treatment notes:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const openNewForm = () => {
    setFormData({
      id: null,
      treatmentDate: localNow(),
      providerName: providers.find(p => p.username === doctorName)?.fullName || '',
      description: '',
      instructions: '',
      followUpRequired: 'No',
      nextAssessmentDate: '',
      followUpReason: '',
      followUpReminder: false
    });
    setIsEditing(false);
    setIsFormOpen(true);
  };

  const openEditForm = (note) => {
    setFormData({
      id: note.id,
      treatmentDate: note.treatmentDate ? note.treatmentDate.slice(0, 16) : localNow(),
      providerName: note.providerName || '',
      description: note.description || '',
      instructions: note.instructions || '',
      followUpRequired: note.followUpRequired || 'No',
      nextAssessmentDate: note.nextAssessmentDate || '',
      followUpReason: note.followUpReason || '',
      followUpReminder: note.followUpReminder || false
    });
    setIsEditing(true);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCaseId) {
      alert("Please select a wound case.");
      return;
    }

    setLoading(true);

    try {
      // 1. Get the latest assessment for this case since backend TreatmentNote requires an assessmentId
      const assmtRes = await axios.get(`http://localhost:8080/api/assessments/wound/${selectedCaseId}`, { headers: { Authorization: `Bearer ${token}` } });
      const assessments = assmtRes.data || [];
      if (assessments.length === 0) {
        alert("Cannot add a treatment note because no clinical assessment exists for this wound case yet. Please create an assessment first.");
        setLoading(false);
        return;
      }

      // Sort descending to get the latest
      assessments.sort((a, b) => new Date(b.assessmentDate) - new Date(a.assessmentDate));
      const targetAssessmentId = assessments[0].id;

      const payload = {
        ...formData,
        assessmentId: targetAssessmentId,
        treatmentDate: new Date(formData.treatmentDate).toISOString()
      };

      if (isEditing) {
        await axios.put(`http://localhost:8080/api/treatments/${formData.id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      } else {
        await axios.post('http://localhost:8080/api/treatments', payload, { headers: { Authorization: `Bearer ${token}` } });
      }
      fetchNotes();
      setIsFormOpen(false);
    } catch (err) {
      console.error('Submit failed', err);
      alert('Failed to save treatment note.');
    } finally {
      setLoading(false);
    }
  };

  const openBillingForm = () => {
    setBillingForm(initialBillingForm);
    setIsBillingFormOpen(true);
  };

  // Creates the billing/analytics-facing TreatmentRecord via the real
  // backend endpoint (POST /api/treatment-records, DOCTOR-only). This is
  // what the Billing page's "Link Existing Clinical Treatment" dropdown
  // and the Executive Analytics Dashboard's treatment/doctor-workload
  // numbers read from — previously nothing in the system ever created one.
  const handleSubmitBillableTreatment = async (e) => {
    e.preventDefault();
    if (!activeCase) {
      alert('Please select a wound case first.');
      return;
    }
    setLoggingTreatment(true);
    try {
      await axios.post(
          'http://localhost:8080/api/treatment-records',
          {
            patientId: activeCase.patientId,
            doctorId: doctorId ? Number(doctorId) : null,
            doctorName,
            woundType: activeCase.woundType,
            treatmentType: billingForm.treatmentType,
            durationMinutes: billingForm.durationMinutes ? Number(billingForm.durationMinutes) : null,
            cost: billingForm.cost ? Number(billingForm.cost) : 0,
            outcomeStatus: billingForm.outcomeStatus,
            clinicalNotes: billingForm.clinicalNotes,
          },
          { headers: { Authorization: `Bearer ${token}` } }
      );
      setIsBillingFormOpen(false);
      alert('Treatment logged for billing and analytics.');
    } catch (err) {
      console.error('Failed to log billable treatment', err);
      alert(err?.response?.data?.message || 'Failed to log treatment.');
    } finally {
      setLoggingTreatment(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this treatment note?")) {
      try {
        await axios.delete(`http://localhost:8080/api/treatments/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        fetchNotes();
      } catch (err) {
        console.error('Failed to delete', err);
        alert('Failed to delete treatment note.');
      }
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Unknown';
    return new Date(dateStr).toLocaleString();
  };

  const renderTableRow = (note, type) => (
      <tr key={note.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
        <td style={{ padding: '1rem', fontWeight: 600, color: type === 'Latest' ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {type === 'Latest' ? <CheckCircle size={16} /> : <FileText size={16} />} {type}
          </div>
        </td>
        <td style={{ padding: '1rem', whiteSpace: 'nowrap', fontSize: '0.9rem' }}>{formatDate(note.treatmentDate)}</td>
        <td style={{ padding: '1rem', fontSize: '0.9rem' }}>{note.providerName}</td>
        <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
          <div style={{ marginBottom: '0.25rem' }}>{note.description}</div>
          {note.instructions && <div style={{ fontSize: '0.8rem', color: '#64748b' }}><strong>Instructions:</strong> {note.instructions}</div>}
        </td>
        <td style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button onClick={() => openEditForm(note)} className="btn btn-secondary" style={{ padding: '0.35rem', fontSize: '0.75rem' }} title="Edit"><Edit2 size={14} /></button>
            <button onClick={() => handleDelete(note.id)} className="btn btn-secondary" style={{ padding: '0.35rem', fontSize: '0.75rem', color: '#ef4444' }} title="Delete"><Trash2 size={14} /></button>
          </div>
        </td>
      </tr>
  );

  const activeCase = cases.find(c => c.id === parseInt(selectedCaseId, 10));
  const activePatient = activeCase ? patients.find(p => p.patientId === activeCase.patientId) : null;

  return (
      <Layout pageTitle="Treatment Notes" role={role}>
        <div>
          <button
              onClick={() => navigate(-1)}
              className="btn btn-secondary"
              style={{ marginBottom: '1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <ArrowLeft size={16} /> Back to Case
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ margin: 0 }}>Treatment Notes</h1>
              <p style={{ color: 'var(--color-text-secondary)', marginTop: '0.25rem' }}>Log and track wound treatments and procedures</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <User size={18} color="var(--color-primary)" />
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Patient:</label>
                <select
                    value={selectedPatientId}
                    onChange={handlePatientChange}
                    style={{ border: 'none', background: 'transparent', fontWeight: 600, color: 'var(--color-primary-dark)', cursor: 'pointer', outline: 'none' }}
                >
                  <option value="" disabled>Select Patient...</option>
                  {patients.map(p => (
                      <option key={p.patientId} value={p.patientId}>
                        {p.patientId} - {p.firstName} {p.lastName}
                      </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <Activity size={18} color="var(--color-primary)" />
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Wound:</label>
                <select
                    value={selectedCaseId}
                    onChange={(e) => setSelectedCaseId(e.target.value)}
                    style={{ border: 'none', background: 'transparent', fontWeight: 600, color: 'var(--color-primary-dark)', cursor: 'pointer', outline: 'none', maxWidth: '250px', textOverflow: 'ellipsis' }}
                >
                  <option value="" disabled>Select Wound Case...</option>
                  {cases.filter(c => c.patientId === selectedPatientId).map(c => (
                      <option key={c.id} value={c.id}>
                        {(c.woundId && /^W-\d+$/i.test(c.woundId.trim()) ? c.woundId.trim().toUpperCase() : `W-${String(c.id).padStart(3, '0')}`)} — {c.woundLocation}
                      </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Patient & Wound Information Panel */}
          {activeCase && (
              <div className="card" style={{ marginBottom: '2rem', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
                  <h2 style={{ fontSize: '1.1rem', margin: 0, color: 'var(--color-primary-dark)' }}>
                    Patient & Wound Information
                  </h2>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button onClick={openBillingForm} className="btn btn-secondary" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', padding: '0.4rem 1rem' }}>
                      <Activity size={16} /> Log Billable Treatment
                    </button>
                    <button onClick={openNewForm} className="btn btn-primary" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', padding: '0.4rem 1rem' }}>
                      <Plus size={16} /> Add New Note
                    </button>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Patient ID</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{activePatient ? activePatient.patientId : 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Patient Name</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{activePatient ? `${activePatient.firstName} ${activePatient.lastName}` : 'Unknown'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Wound ID</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{activeCase.woundId || `W-${activeCase.id}`}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Wound Location</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{activeCase.woundLocation}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Wound Type</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{activeCase.woundType || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Registration Date</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{activeCase.createdDate ? new Date(activeCase.createdDate).toLocaleDateString() : 'Unknown'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Assigned Doctor</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{notes[0]?.providerName || doctorName || 'Not assigned'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Assigned Nurse</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{(() => { const a = [...assessments].sort((x, y) => new Date(y.assessmentDate) - new Date(x.assessmentDate)).find(x => x.assessedBy || x.nurseId); return a ? (a.assessedBy || a.nurseId) : 'Not assigned'; })()}</div>
                  </div>
                  {(() => {
                    const latestFollowUp = notes.find(n => n.followUpRequired === 'Yes');
                    return (
                        <>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Next Visit Date</div>
                            <div style={{ fontWeight: 600, color: '#0f172a' }}>{latestFollowUp?.nextAssessmentDate || 'Not Scheduled'}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Follow-up Reason</div>
                            <div style={{ fontWeight: 600, color: '#0f172a' }}>{latestFollowUp?.followUpReason || 'N/A'}</div>
                          </div>
                        </>
                    );
                  })()}
                </div>

                {notes.length > 0 && (
                    <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1.5rem' }}>
                      <h3 style={{ fontSize: '1rem', color: 'var(--color-primary-dark)', margin: '0 0 1rem 0' }}>Recent Treatment Notes (Latest & Previous)</h3>
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                          <thead style={{ backgroundColor: '#f1f5f9', borderBottom: '2px solid #e2e8f0' }}>
                          <tr>
                            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#334155', fontSize: '0.85rem' }}>Note Type</th>
                            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#334155', fontSize: '0.85rem' }}>Date / Time</th>
                            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#334155', fontSize: '0.85rem' }}>Provider</th>
                            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#334155', fontSize: '0.85rem' }}>Description & Instructions</th>
                            <th style={{ padding: '0.75rem 1rem', textAlign: 'center', fontWeight: 600, color: '#334155', fontSize: '0.85rem' }}>Actions</th>
                          </tr>
                          </thead>
                          <tbody>
                          {notes.length > 0 && renderTableRow(notes[0], 'Latest')}
                          {notes.length > 1 && renderTableRow(notes[1], 'Previous')}
                          </tbody>
                        </table>
                      </div>
                    </div>
                )}
              </div>
          )}

          {isBillingFormOpen && (
              <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid var(--color-primary)' }}>
                <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Activity size={18} color="var(--color-primary)" /> Log Billable Treatment
                </h2>
                <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>
                  For {activePatient ? `${activePatient.firstName} ${activePatient.lastName}` : 'this patient'} • Wound type: {activeCase?.woundType || 'N/A'}
                </p>
                <form onSubmit={handleSubmitBillableTreatment}>
                  <div className="form-grid" style={{ marginBottom: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Treatment Type *</label>
                      <select
                          className="form-select"
                          value={billingForm.treatmentType}
                          onChange={(e) => setBillingForm(prev => ({ ...prev, treatmentType: e.target.value }))}
                      >
                        <option value="Dressing Change">Dressing Change</option>
                        <option value="Debridement">Debridement</option>
                        <option value="Negative Pressure Therapy">Negative Pressure Therapy (NPWT)</option>
                        <option value="Compression Therapy">Compression Therapy</option>
                        <option value="Wound Cleaning">Wound Cleaning</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Outcome *</label>
                      <select
                          className="form-select"
                          value={billingForm.outcomeStatus}
                          onChange={(e) => setBillingForm(prev => ({ ...prev, outcomeStatus: e.target.value }))}
                      >
                        <option value="Improving">Improving</option>
                        <option value="Healed">Healed</option>
                        <option value="Under Observation">Under Observation</option>
                        <option value="Unchanged">Unchanged</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Duration (minutes)</label>
                      <input
                          type="number"
                          min="0"
                          className="form-control"
                          value={billingForm.durationMinutes}
                          onChange={(e) => setBillingForm(prev => ({ ...prev, durationMinutes: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Cost (Rs.)</label>
                      <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="form-control"
                          value={billingForm.cost}
                          onChange={(e) => setBillingForm(prev => ({ ...prev, cost: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label className="form-label">Clinical Notes (optional)</label>
                    <textarea
                        className="form-control"
                        rows={2}
                        value={billingForm.clinicalNotes}
                        onChange={(e) => setBillingForm(prev => ({ ...prev, clinicalNotes: e.target.value }))}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="submit" className="btn btn-primary" disabled={loggingTreatment}>
                      {loggingTreatment ? 'Saving...' : 'Save Treatment'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setIsBillingFormOpen(false)} disabled={loggingTreatment}>
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
          )}

          {isFormOpen && (
              <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid var(--color-primary)' }}>
                <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={18} color="var(--color-primary)" /> {isEditing ? 'Edit Treatment Note' : 'Add New Treatment Note'}
                </h2>
                <form onSubmit={handleSubmit}>
                  <div className="form-grid" style={{ marginBottom: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Treatment Date/Time *</label>
                      <input
                          type="datetime-local"
                          name="treatmentDate"
                          className="form-input"
                          required
                          value={formData.treatmentDate}
                          onChange={handleInputChange}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Provider Name (Doctor/Nurse) *</label>
                      <select
                          name="providerName"
                          className="form-input"
                          required
                          value={formData.providerName}
                          onChange={handleInputChange}
                      >
                        <option value="">Select doctor / nurse</option>
                        {providers.some(p => p.role === 'DOCTOR') && (
                            <optgroup label="Doctors">
                              {providers.filter(p => p.role === 'DOCTOR').map(p => (
                                  <option key={p.username} value={p.fullName}>{p.fullName}</option>
                              ))}
                            </optgroup>
                        )}
                        {providers.some(p => p.role === 'NURSE') && (
                            <optgroup label="Nurses">
                              {providers.filter(p => p.role === 'NURSE').map(p => (
                                  <option key={p.username} value={p.fullName}>{p.fullName}</option>
                              ))}
                            </optgroup>
                        )}
                        {formData.providerName && !providers.some(p => p.fullName === formData.providerName) && (
                            <option value={formData.providerName}>{formData.providerName}</option>
                        )}
                      </select>
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label className="form-label">Treatment Description *</label>
                    <textarea
                        name="description"
                        className="form-input"
                        rows="3"
                        required
                        placeholder="Describe the treatment performed..."
                        value={formData.description}
                        onChange={handleInputChange}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label className="form-label">Additional Instructions / Patient Advice</label>
                    <textarea
                        name="instructions"
                        className="form-input"
                        rows="2"
                        placeholder="Any follow-up instructions..."
                        value={formData.instructions}
                        onChange={handleInputChange}
                    />
                  </div>

                  {/* Follow-up Management Section */}
                  <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1.5rem' }}>
                    <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: 'var(--color-primary-dark)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Activity size={18} /> Follow-up Management
                    </h3>

                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                      <label className="form-label" style={{ fontWeight: 600 }}>Follow-up Required?</label>
                      <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.25rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                          <input type="radio" name="followUpRequired" value="Yes" checked={formData.followUpRequired === 'Yes'} onChange={handleInputChange} />
                          <span style={{ fontWeight: 600 }}>Yes (Next Visit)</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', color: '#b91c1c' }}>
                          <input type="radio" name="followUpRequired" value="No" checked={formData.followUpRequired === 'No'} onChange={handleInputChange} />
                          <span style={{ fontWeight: 600 }}>No (Complete Case)</span>
                        </label>
                      </div>
                    </div>

                    {formData.followUpRequired === 'Yes' && (
                        <>
                          <div className="form-grid" style={{ marginBottom: '1rem' }}>
                            <div className="form-group">
                              <label className="form-label">Next assessment date</label>
                              <input type="date" name="nextAssessmentDate" className="form-input" value={formData.nextAssessmentDate} onChange={handleInputChange} />
                            </div>
                            <div className="form-group">
                              <label className="form-label">Follow-up reason</label>
                              <input type="text" name="followUpReason" className="form-input" placeholder="e.g. Routine check, Dressing change" value={formData.followUpReason} onChange={handleInputChange} />
                            </div>
                          </div>
                          <div className="form-group">
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                              <input type="checkbox" name="followUpReminder" checked={formData.followUpReminder} onChange={handleInputChange} />
                              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Set automated reminder for next visit</span>
                            </label>
                          </div>
                        </>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                    <button type="button" onClick={() => setIsFormOpen(false)} className="btn btn-secondary">Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <CheckCircle size={16} /> {loading ? 'Saving...' : 'Save Note'}
                    </button>
                  </div>
                </form>
              </div>
          )}

          <div>
            {notes.length === 0 ? (
                <>
                  <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Treatment Notes</h2>
                  <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-secondary)', background: '#f8fafc', borderRadius: '8px' }}>
                    <p>No treatment notes found for this case.</p>
                  </div>
                </>
            ) : null}
          </div>
        </div>
      </Layout>
  );
}