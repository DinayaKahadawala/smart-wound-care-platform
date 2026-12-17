import { useState, useEffect } from 'react';
import { Plus, User, FileClock, Activity, X, Check, ArrowRight, UserPlus, Phone, ShieldAlert, AlertCircle } from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Layout from '../../../common/components/Layout';


export default function PatientCases() {
  const role = (localStorage.getItem('role') || 'doctor').toLowerCase();
  const location = useLocation();
  const navigate = useNavigate();
  const { id: routePatId } = useParams();
  const [searchParams] = useSearchParams();
  const queryCaseId = searchParams.get('caseId');

  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [allCases, setAllCases] = useState([]);


  const [customWoundType, setCustomWoundType] = useState('');

  const [newCaseData, setNewCaseData] = useState({
    patientId: '',
    woundId: '',
    woundLocation: '',
    woundType: 'Diabetic Foot Ulcer',
    status: 'New'
  });

  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchAllCases = async () => {
    try {
      const res = await axios.get(`http://localhost:8080/api/wound-cases?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
      setAllCases(res.data);
    } catch (err) {
      console.error('Error fetching all wound cases:', err);
    }
  };

  useEffect(() => {
    fetchAllCases();
  }, []);

  // Sync selected patient when routePatId changes in URL
  useEffect(() => {
    if (routePatId && patients.length > 0) {
      const targetId = routePatId;
      const matched = patients.find(p => p.patientId === targetId);
      if (matched && matched.patientId !== selectedPatientId) {
        setSelectedPatientId(matched.patientId);
        setSelectedPatient(matched);
      }
    }
  }, [routePatId, patients]);

  useEffect(() => {
    if (selectedPatientId) {
      fetchCases(selectedPatientId);
    }
  }, [selectedPatientId]);

  // Sync selected case when queryCaseId changes in URL or cases are loaded
  useEffect(() => {
    if (queryCaseId && cases.length > 0) {
      const targetCaseId = parseInt(queryCaseId, 10);
      const matched = cases.find(c => c.id === targetCaseId);
      if (matched && (!selectedCase || selectedCase.id !== matched.id)) {
        setSelectedCase(matched);
      }
    }
  }, [queryCaseId, cases]);

  const fetchPatients = async () => {
    try {
      const res = await axios.get(`http://localhost:8080/api/patients?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
      setPatients(res.data.data);
      if (res.data.data.length > 0) {
        const targetId = routePatId ? routePatId : null;
        const matched = targetId ? res.data.data.find(p => p.patientId === targetId) : null;
        const activePat = matched || res.data.data[0];
        setSelectedPatientId(activePat.patientId);
        setSelectedPatient(activePat);
      }

    } catch (err) {
      console.error('Error fetching patients:', err);
      // Previously this fell back to 5 hardcoded fake patients (e.g.
      // "K. M. Sunil Perera") when the request failed, which could make a
      // real network/auth error on the real patient list look like a
      // working screen full of real-looking people. Show an honest empty
      // state + toast instead, same as every other error path in this file.
      setPatients([]);
      setSelectedPatientId(null);
      setSelectedPatient(null);
      setToastMessage('Could not load patients from the server. Please check your connection and try again.');
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  const fetchCases = async (patId) => {
    setLoading(true);
    try {
      const res = await axios.get(`http://localhost:8080/api/wound-cases/patient/${patId}?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
      const sorted = [...res.data].sort((a, b) => {
        const numA = parseInt((a.woundId || '').replace(/\D/g, '') || a.id || 0, 10);
        const numB = parseInt((b.woundId || '').replace(/\D/g, '') || b.id || 0, 10);
        return numA - numB;
      });
      setCases(sorted);
      if (sorted.length > 0) {
        // If query param specifies a case ID, select that case
        const targetCaseId = queryCaseId ? parseInt(queryCaseId, 10) : null;
        const matched = targetCaseId ? sorted.find(c => c.id === targetCaseId) : null;
        setSelectedCase(matched || sorted[0]);
      } else {
        setSelectedCase(null);
      }
    } catch (err) {
      console.error('Error fetching cases:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchNextCaseId = async () => {
    try {
      const res = await axios.get(`http://localhost:8080/api/wound-cases/next-id?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data?.nextWoundId) {
        return res.data.nextWoundId;
      }
    } catch (err) {
      console.warn('Could not fetch next case ID from server, falling back to calculation:', err);
    }
    // Fallback: calculate from all cases
    try {
      const allRes = await axios.get(`http://localhost:8080/api/wound-cases?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
      if (allRes.data && Array.isArray(allRes.data)) {
        let maxNum = 0;
        allRes.data.forEach(c => {
          const m = (c.woundId || '').match(/\d+/);
          if (m) {
            const val = parseInt(m[0], 10);
            if (val > maxNum) maxNum = val;
          }
        });
        return `W-${String(maxNum + 1).padStart(3, '0')}`;
      }
    } catch (e) {}
    return 'W-013';
  };

  const handleOpenNewCaseModal = async () => {
    const nextId = await fetchNextCaseId();
    setNewCaseData(prev => ({
      ...prev,
      patientId: selectedPatientId || (patients[0]?.patientId || ''),
      woundId: nextId,
      woundLocation: '',
      woundType: 'Diabetic Foot Ulcer',
      status: 'New'
    }));
    setShowModal(true);
  };

  const handlePatientChange = (e) => {
    const patId = e.target.value;
    setSelectedPatientId(patId);
    const pat = patients.find(p => p.patientId === patId);
    setSelectedPatient(pat);
    navigate(`/patients/${patId}`);
  };



  const handleCreateCase = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      let targetPatientId = newCaseData.patientId || selectedPatientId;



      // Determine final wound type (custom or chosen)
      const finalWoundType = (newCaseData.woundType === 'Custom' || newCaseData.woundType === 'Other')
          ? (customWoundType.trim() || 'Other')
          : newCaseData.woundType;

      const finalWoundLocation = newCaseData.woundLocation.trim() || 'General Location';
      const finalWoundId = newCaseData.woundId.trim();

      const res = await axios.post('http://localhost:8080/api/wound-cases', {
        patientId: targetPatientId,
        woundId: finalWoundId || undefined,
        woundLocation: finalWoundLocation,
        woundType: finalWoundType,
        status: newCaseData.status
      }, { headers: { Authorization: `Bearer ${token}` } });

      setToastMessage(`Wound case "${res.data.woundId}" created successfully!`);
      setTimeout(() => setToastMessage(null), 4000);

      setShowModal(false);
      setNewCaseData({
        patientId: '',
        woundId: '',
        woundLocation: '',
        woundType: 'Diabetic Foot Ulcer',
        status: 'New'
      });
      setCustomWoundType('');

      // Refresh cases and select the new case
      await fetchCases(targetPatientId);
      fetchAllCases();
      setSelectedPatientId(targetPatientId);
      setSelectedCase(res.data);
      navigate(`/patients/${targetPatientId}?caseId=${res.data.id}`);
    } catch (err) {
      console.error('Error creating wound case:', err);
      const errMsg = err.response?.data?.message || err.message || 'Failed to create wound case.';
      alert(`Error creating wound case: ${errMsg}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Note: status changes now happen on the Wound Case Detail page
  // (WoundCaseDetail.jsx) since the "Clinical Management" section that
  // used to be shown inline here was moved to its own page.

  return (
      <Layout pageTitle="Wound Case Management" role={role}>
        <div>
          {/* Toast notification */}
          {toastMessage && (
              <div style={{
                position: 'fixed',
                top: '20px',
                right: '20px',
                background: 'var(--color-primary-dark)',
                color: '#fff',
                padding: '0.875rem 1.5rem',
                borderRadius: '8px',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Check size={20} />
                {toastMessage}
              </div>
          )}

          {/* Header & Patient Selector */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ marginBottom: '0.25rem' }}>Patient Wound Care Management</h1>
              <p style={{ color: 'var(--color-text-secondary)' }}>Clinical Wound Assessment & Healing Progress Module</p>
            </div>

            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <User size={18} color="var(--color-primary)" />
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Patient:</label>
                <select
                    value={selectedPatientId || ''}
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

              <button className="btn btn-primary" onClick={handleOpenNewCaseModal}>
                <Plus size={16} /> New Wound Case
              </button>
            </div>
          </div>


          {/* All Active Wound Cases (system-wide) */}
          <div style={{ marginBottom: '2.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={20} color="var(--color-primary)" /> All Active Wound Cases ({allCases.filter(c => ['New', 'Under Assessment', 'Under Treatment', 'Follow-up Required', 'Healing'].includes(c.status)).length})
            </h2>
            <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid var(--color-border)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
              <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f1f5f9' }}>
                <tr style={{ color: '#475569', fontSize: '0.85rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '0.875rem 1rem', fontWeight: 600 }}>Patient</th>
                  <th style={{ padding: '0.875rem 1rem', fontWeight: 600 }}>Case ID</th>
                  <th style={{ padding: '0.875rem 1rem', fontWeight: 600 }}>Location</th>
                  <th style={{ padding: '0.875rem 1rem', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '0.875rem 1rem', fontWeight: 600, textAlign: 'right' }}>Action</th>
                </tr>
                </thead>
                <tbody>
                {allCases.filter(c => ['New', 'Under Assessment', 'Under Treatment', 'Follow-up Required', 'Healing'].includes(c.status)).length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No active wound cases found.</td>
                    </tr>
                ) : (
                    allCases
                        .filter(c => ['New', 'Under Assessment', 'Under Treatment', 'Follow-up Required', 'Healing'].includes(c.status))
                        .map((c) => {
                          const p = patients.find(pat => pat.patientId === c.patientId);
                          const getStatusColor = (status) => {
                            const s = status ? status.toLowerCase() : '';
                            if (s === 'new' || s === 'active') return { bg: '#e0f2fe', text: '#0369a1' };
                            if (s === 'under assessment') return { bg: '#f3e8ff', text: '#7e22ce' };
                            if (s === 'under treatment') return { bg: '#ffedd5', text: '#c2410c' };
                            if (s === 'follow-up required') return { bg: '#fef9c3', text: '#a16207' };
                            if (s === 'healing') return { bg: '#ccfbf1', text: '#0f766e' };
                            return { bg: '#f1f5f9', text: '#475569' };
                          };
                          const colors = getStatusColor(c.status);
                          return (
                              <tr key={c.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                                <td style={{ padding: '0.875rem 1rem', fontWeight: 600 }}>
                                  {p ? `${p.patientId} - ${p.firstName} ${p.lastName}` : c.patientId}
                                </td>
                                <td style={{ padding: '0.875rem 1rem' }}>
                                  {c.woundId && /^W-\d+$/i.test(c.woundId.trim()) ? c.woundId.trim().toUpperCase() : `W-${String(c.id).padStart(3, '0')}`}
                                </td>
                                <td style={{ padding: '0.875rem 1rem' }}>{c.woundLocation}</td>
                                <td style={{ padding: '0.875rem 1rem' }}>
                                  <span className="badge" style={{ background: colors.bg, color: colors.text }}>{c.status}</span>
                                </td>
                                <td style={{ padding: '0.875rem 1rem', textAlign: 'right' }}>
                                  <button
                                      className="btn btn-sm"
                                      onClick={() => navigate(`/wound-cases/${c.id}`)}
                                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.35rem 0.75rem', background: 'var(--color-primary)', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                                  >
                                    View <ArrowRight size={14} />
                                  </button>
                                </td>
                              </tr>
                          );
                        })
                )}
                </tbody>
              </table>
            </div>
          </div>



          {/* Active Wound Cases Grid */}
          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={20} color="var(--color-primary)" /> Wound Cases for Patient ({cases.length})
            </h2>

            {loading ? (
                <p style={{ color: 'var(--color-text-secondary)' }}>Loading wound cases...</p>
            ) : cases.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                  <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.125rem' }}>No wound cases found for this patient.</p>
                  <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={handleOpenNewCaseModal}>
                    <Plus size={16} /> Create First Wound Case
                  </button>
                </div>
            ) : (
                <div className="card-grid-2">
                  {cases.map((c) => {
                    const getStatusColor = (status) => {
                      const s = status ? status.toLowerCase() : '';
                      if (s === 'new' || s === 'active') return { bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd' };
                      if (s === 'under assessment') return { bg: '#f3e8ff', text: '#7e22ce', border: '#e9d5ff' };
                      if (s === 'under treatment') return { bg: '#ffedd5', text: '#c2410c', border: '#fed7aa' };
                      if (s === 'follow-up required') return { bg: '#fef9c3', text: '#a16207', border: '#fef08a' };
                      if (s === 'healing') return { bg: '#ccfbf1', text: '#0f766e', border: '#99f6e4' };
                      if (s === 'healed') return { bg: '#dcfce7', text: '#15803d', border: '#bbf7d0' };
                      return { bg: '#f1f5f9', text: '#475569', border: '#e2e8f0' }; // archived, closed, other
                    };
                    const colors = getStatusColor(c.status);

                    return (
                        <div
                            key={c.id}
                            className="card"
                            onClick={() => navigate(`/wound-cases/${c.id}`)}
                            style={{
                              cursor: 'pointer',
                              borderColor: 'var(--color-border)',
                              borderWidth: '1px',
                              boxShadow: 'var(--shadow-sm)',
                              background: '#ffffff'
                            }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                            <div>
                              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Case Identifier</span>
                              <h3 style={{ margin: '0.125rem 0', color: 'var(--color-primary-dark)' }}>
                                {c.woundId && /^W-\d+$/i.test(c.woundId.trim()) ? c.woundId.trim().toUpperCase() : `W-${String(c.id).padStart(3, '0')}`}
                              </h3>
                            </div>
                            <span className="badge" style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}>
                      {c.status}
                    </span>
                          </div>

                          <div style={{ fontSize: '0.875rem', lineHeight: '1.7', color: 'var(--color-text-primary)' }}>
                            <p style={{ margin: 0 }}><strong>Location:</strong> {c.woundLocation}</p>
                            <p style={{ margin: 0 }}><strong>Type:</strong> {c.woundType}</p>
                            {c.createdDate && (
                                <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: '0.8125rem' }}>
                                  <strong>Recorded:</strong> {new Date(c.createdDate).toLocaleDateString()}
                                </p>
                            )}
                          </div>

                          <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem' }}>
                            <Link
                                to={`/progress/${c.id}`}
                                className="btn btn-secondary"
                                style={{ padding: '0.375rem 0.75rem', fontSize: '0.8125rem' }}
                                onClick={(e) => e.stopPropagation()}
                            >
                              <FileClock size={14} /> Progress Chart
                            </Link>

                            <button
                                className="btn"
                                onClick={(e) => { e.stopPropagation(); navigate(`/wound-cases/${c.id}`); }}
                                style={{
                                  background: 'var(--color-bg)',
                                  color: 'var(--color-text-primary)',
                                  padding: '0.375rem 0.75rem',
                                  fontSize: '0.8125rem'
                                }}
                            >
                              View Details <ArrowRight size={14} />
                            </button>
                          </div>
                        </div>
                    );
                  })}
                </div>
            )}
          </div>

          {/* Modal: Create New Wound Case */}
          {showModal && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(15, 23, 42, 0.6)',
                backdropFilter: 'blur(4px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: '1rem'
              }}>
                <div className="card" style={{ width: '100%', maxWidth: '540px', background: '#fff', boxShadow: 'var(--shadow-lg)', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--color-text-primary)' }}>Wound Case</h2>
                      <p style={{ margin: '2px 0 0 0', fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                        Give any patient name, case title, and classification
                      </p>
                    </div>
                    <button
                        onClick={() => setShowModal(false)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-secondary)' }}
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <form onSubmit={handleCreateCase}>

                    {/* Patient Selection */}
                    <div className="form-group">
                      <label className="form-label">
                        Patient <span style={{ color: 'var(--color-danger)' }}>*</span>
                      </label>
                      <select
                          className="form-input"
                          required
                          value={newCaseData.patientId}
                          onChange={(e) => setNewCaseData({ ...newCaseData, patientId: e.target.value })}
                      >
                        <option value="" disabled>Select Patient...</option>
                        {patients.map(p => (
                            <option key={p.patientId} value={p.patientId}>
                              {p.patientId} - {p.firstName} {p.lastName}
                            </option>
                        ))}
                      </select>
                    </div>

                    {/* Case ID - Automatically Pre-filled in Sequential Order */}
                    <div className="form-group">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <label className="form-label" style={{ margin: 0, fontWeight: 600 }}>
                          Case ID <span style={{ color: 'var(--color-danger)' }}>*</span>
                        </label>
                        <span style={{ fontSize: '0.75rem', color: '#047857', background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '0.15rem 0.55rem', borderRadius: '9999px', fontWeight: 600 }}>
                    ✓ Auto-Assigned Sequential ID
                  </span>
                      </div>
                      <input
                          type="text"
                          placeholder="e.g. W-013"
                          className="form-input"
                          required
                          readOnly
                          value={newCaseData.woundId}
                          style={{ fontWeight: 700, letterSpacing: '0.04em', color: 'var(--color-primary-dark)', background: '#f8fafc', fontSize: '0.95rem', cursor: 'not-allowed' }}
                      />
                      <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.75rem', marginTop: '3px', display: 'block' }}>
                        Sequential Case ID generated based on patient registration order (<strong>{newCaseData.woundId || 'Next in sequence'}</strong>).
                      </small>
                    </div>

                    {/* Anatomical Location */}
                    <div className="form-group">
                      <label className="form-label">
                        Wound Anatomical Location <span style={{ color: 'var(--color-danger)' }}>*</span>
                      </label>
                      <select
                          className="form-input"
                          required
                          value={newCaseData.woundLocation}
                          onChange={(e) => setNewCaseData({ ...newCaseData, woundLocation: e.target.value })}
                      >
                        <option value="">Select Location...</option>
                        <option value="Head / Face">Head / Face</option>
                        <option value="Neck">Neck</option>
                        <option value="Chest / Thorax">Chest / Thorax</option>
                        <option value="Abdomen">Abdomen</option>
                        <option value="Back / Sacrum">Back / Sacrum</option>
                        <option value="Left Arm">Left Arm</option>
                        <option value="Right Arm">Right Arm</option>
                        <option value="Left Leg">Left Leg</option>
                        <option value="Right Leg">Right Leg</option>
                        <option value="Left Foot / Heel">Left Foot / Heel</option>
                        <option value="Right Foot / Heel">Right Foot / Heel</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    {/* Wound Type / Classification with Custom Name support */}
                    <div className="form-group">
                      <label className="form-label">Wound Type / Classification</label>
                      <select
                          className="form-input"
                          value={newCaseData.woundType}
                          onChange={(e) => setNewCaseData({ ...newCaseData, woundType: e.target.value })}
                      >
                        <option value="Diabetic Foot Ulcer">Diabetic Foot Ulcer</option>
                        <option value="Pressure Injury (Stage 1)">Pressure Injury (Stage 1)</option>
                        <option value="Pressure Injury (Stage 2)">Pressure Injury (Stage 2)</option>
                        <option value="Pressure Injury (Stage 3)">Pressure Injury (Stage 3)</option>
                        <option value="Pressure Injury (Stage 4)">Pressure Injury (Stage 4)</option>
                        <option value="Venous Stasis Ulcer">Venous Stasis Ulcer</option>
                        <option value="Arterial Ulcer">Arterial Ulcer</option>
                        <option value="Post-Surgical Dehiscence">Post-Surgical Dehiscence</option>
                        <option value="Thermal / Chemical Burn">Thermal / Chemical Burn</option>
                        <option value="Traumatic Laceration">Traumatic Laceration</option>
                        <option value="Custom">Custom / Other (Type Any Name)</option>
                      </select>

                      {(newCaseData.woundType === 'Custom' || newCaseData.woundType === 'Other') && (
                          <input
                              type="text"
                              className="form-input"
                              placeholder="Enter any custom wound type name..."
                              style={{ marginTop: '0.5rem' }}
                              value={customWoundType}
                              onChange={(e) => setCustomWoundType(e.target.value)}
                              required
                              autoFocus
                          />
                      )}
                    </div>

                    {/* Status */}
                    <div className="form-group">
                      <label className="form-label">Initial Status</label>
                      <select
                          className="form-input"
                          value={newCaseData.status}
                          onChange={(e) => setNewCaseData({ ...newCaseData, status: e.target.value })}
                      >
                        <option value="New">New</option>
                        <option value="Under Assessment">Under Assessment</option>
                        <option value="Under Treatment">Under Treatment</option>
                        <option value="Follow-up Required">Follow-up Required</option>
                        <option value="Healing">Healing</option>
                        <option value="Healed">Healed</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                      <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? 'Creating Case...' : 'Create Wound Case'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
          )}


        </div>
      </Layout>
  );
}