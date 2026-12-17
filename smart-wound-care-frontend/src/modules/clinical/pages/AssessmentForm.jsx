import { useState, useEffect } from 'react';
import axios from 'axios';
import { Check, AlertCircle, ArrowLeft, ShieldCheck, Activity } from 'lucide-react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import Layout from '../../../common/components/Layout';

export default function AssessmentForm() {
  const role = (localStorage.getItem('role') || 'doctor').toLowerCase();
  const isDoctor = role === 'doctor';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const preselectedCaseId = searchParams.get('caseId') || searchParams.get('woundCaseId') || location.state?.caseId;

  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState(preselectedCaseId ? parseInt(preselectedCaseId, 10) : 1);
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');

  // The EXACT 19 fields requested by the user
  const [formData, setFormData] = useState({
    assessmentDate: new Date().toISOString().slice(0, 16), // datetime-local format
    woundLocation: '',
    woundType: '',
    length: '',
    width: '',
    depth: '',
    area: '',
    woundBedCondition: '',
    woundEdges: '',
    tissueType: '',
    exudateLevel: 'None',
    exudateType: 'Serous',
    infectionIndicators: '',
    painLevel: 0,
    odor: 'None',
    periwoundCondition: '',
    treatmentDetails: '',
    doctorNotes: ''
  });

  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [prevAssessment, setPrevAssessment] = useState(null);

  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchCases();
  }, []);

  // Auto-calculate Area
  useEffect(() => {
    const l = parseFloat(formData.length);
    const w = parseFloat(formData.width);
    if (!isNaN(l) && !isNaN(w)) {
      setFormData(prev => ({ ...prev, area: (l * w).toFixed(2) }));
    } else {
      setFormData(prev => ({ ...prev, area: '' }));
    }
  }, [formData.length, formData.width]);

  // Auto-calculate Pain Level
  useEffect(() => {
    let pain = 0;
    const { woundType, depth, area, woundBedCondition, exudateLevel, exudateType, infectionIndicators } = formData;

    // Wound Type
    if (woundType === 'Arterial Ulcer') pain += 3;
    else if (woundType === 'Burn' || woundType === 'Traumatic Wound' || woundType === 'Surgical Wound') pain += 2;

    // Wound Condition
    if (woundBedCondition === 'Infected') pain += 3;
    else if (woundBedCondition === 'Necrotic/Eschar') pain += 2;

    // Exudate
    if (exudateLevel === 'Large') pain += 1;
    if (exudateType === 'Purulent') pain += 2;

    // Infection signs
    if (infectionIndicators && infectionIndicators.toLowerCase() !== 'none' && infectionIndicators.trim() !== '') pain += 2;

    // Size and Depth
    const d = parseFloat(depth);
    if (!isNaN(d)) {
      if (d >= 3) pain += 2;
      else if (d >= 1) pain += 1;
    }

    const a = parseFloat(area);
    if (!isNaN(a) && a > 20) pain += 1;

    // Cap between 1 and 10
    pain = Math.min(Math.max(pain, 1), 10);

    setFormData(prev => ({ ...prev, painLevel: pain }));
  }, [
    formData.woundType,
    formData.depth,
    formData.area,
    formData.woundBedCondition,
    formData.exudateLevel,
    formData.exudateType,
    formData.infectionIndicators
  ]);

  // Auto-fill Wound Location and Type based on selected case
  useEffect(() => {
    const selectedCase = cases.find(c => c.id === parseInt(selectedCaseId, 10));
    if (selectedCase) {
      setFormData(prev => ({
        ...prev,
        woundLocation: prev.woundLocation || selectedCase.woundLocation || '',
        woundType: prev.woundType || selectedCase.woundType || ''
      }));
    }

    // Fetch previous assessment for comparison
    if (selectedCaseId) {
      axios.get(`http://localhost:8080/api/assessments/wound/${selectedCaseId}`, { headers: { Authorization: `Bearer ${token}` } })
          .then(res => {
            if (res.data && res.data.length > 0) {
              const sorted = res.data.sort((a, b) => new Date(b.assessmentDate) - new Date(a.assessmentDate));
              setPrevAssessment(sorted[0]);
            } else {
              setPrevAssessment(null);
            }
          })
          .catch(err => setPrevAssessment(null));
    }
  }, [selectedCaseId, cases]);

  const renderComparison = (field, unit) => {
    if (!prevAssessment || prevAssessment[field] === undefined || prevAssessment[field] === null || prevAssessment[field] === 0) return null;
    const prevVal = prevAssessment[field];
    const currentVal = parseFloat(formData[field]);
    let changeText = '';
    let color = 'var(--color-text-secondary)';

    if (!isNaN(currentVal)) {
      const diff = currentVal - prevVal;
      if (diff > 0) {
        changeText = `(+${diff.toFixed(1)} ${unit})`;
        color = '#ef4444'; // Red = Worse (bigger wound)
      } else if (diff < 0) {
        changeText = `(${diff.toFixed(1)} ${unit})`;
        color = '#10b981'; // Green = Better (smaller wound)
      } else {
        changeText = '(No change)';
      }
    }

    return (
        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginTop: '0.25rem' }}>
          Previous: {prevVal} {unit} <span style={{ color, marginLeft: '0.25rem', fontWeight: 600 }}>{changeText}</span>
        </div>
    );
  };

  const fetchCases = async () => {
    try {
      const [casesRes, patientsRes] = await Promise.allSettled([
        axios.get('http://localhost:8080/api/wound-cases', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:8080/api/patients', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (casesRes.status === 'fulfilled') {
        const caseList = [...casesRes.value.data].sort((a, b) => {
          const numA = parseInt((a.woundId || '').replace(/\D/g, '') || a.id || 0, 10);
          const numB = parseInt((b.woundId || '').replace(/\D/g, '') || b.id || 0, 10);
          return numA - numB;
        });
        setCases(caseList);
        if (caseList.length > 0) {
          if (preselectedCaseId && caseList.some(c => c.id === parseInt(preselectedCaseId, 10))) {
            setSelectedCaseId(parseInt(preselectedCaseId, 10));
          } else {
            setSelectedCaseId(caseList[0].id);
          }
        }
      }

      if (patientsRes.status === 'fulfilled') {
        setPatients(patientsRes.value.data.data);
      }

      // Initialize selectedPatientId based on the first selected case
      if (casesRes.status === 'fulfilled' && patientsRes.status === 'fulfilled') {
        const loadedCases = casesRes.value.data;
        let initialCaseId = preselectedCaseId ? parseInt(preselectedCaseId, 10) : (loadedCases.length > 0 ? loadedCases[0].id : null);

        if (initialCaseId) {
          const initialCase = loadedCases.find(c => c.id === initialCaseId);
          if (initialCase) {
            setSelectedPatientId(initialCase.patientId);
          }
        }
      }
    } catch (err) {
      console.warn('Backend not responding, using fallback case list:', err.message);
    }
  };

  const handlePatientChange = (e) => {
    const patId = e.target.value;
    setSelectedPatientId(patId);

    // Auto-select the first wound case for this new patient
    const firstCaseForPat = cases.find(c => c.patientId === patId);
    if (firstCaseForPat) {
      setSelectedCaseId(firstCaseForPat.id);
    } else {
      setSelectedCaseId(''); // No cases for this patient
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    const lengthVal = parseFloat(formData.length);
    const widthVal = parseFloat(formData.width);
    const depthVal = formData.depth !== '' ? parseFloat(formData.depth) : 0;
    const painVal = parseInt(formData.painLevel, 10) || 0;
    const targetCaseId = parseInt(selectedCaseId, 10);

    const payload = {
      woundCaseId: targetCaseId,
      assessmentDate: new Date(formData.assessmentDate).toISOString(),
      woundLocation: formData.woundLocation,
      woundType: formData.woundType,
      length: isNaN(lengthVal) ? 0 : lengthVal,
      width: isNaN(widthVal) ? 0 : widthVal,
      depth: isNaN(depthVal) ? 0 : depthVal,
      area: parseFloat(formData.area) || 0,
      woundBedCondition: formData.woundBedCondition,
      woundEdges: formData.woundEdges,
      tissueType: formData.tissueType,
      exudateLevel: formData.exudateLevel,
      exudateType: formData.exudateType,
      infectionIndicators: formData.infectionIndicators,
      painLevel: painVal,
      odor: formData.odor,
      periwoundCondition: formData.periwoundCondition,
      treatmentDetails: formData.treatmentDetails,
      doctorNotes: formData.doctorNotes
      // No validationStatus here — the backend always starts a freshly
      // created assessment at AWAITING_CARE (waiting on the nurse to
      // perform the dressing described in treatmentDetails/doctorNotes).
    };

    try {
      await axios.post('http://localhost:8080/api/assessments', payload, { headers: { Authorization: `Bearer ${token}` } });
      setSuccessMsg('Wound Assessment saved. It now awaits the nurse to perform the dressing.');
      setTimeout(() => {
        navigate(`/progress/${targetCaseId}`);
      }, 1500);
    } catch (err) {
      console.error('Error saving assessment:', err);
      if (err.response) {
        const data = err.response.data;
        const msg = data?.error || data?.message || JSON.stringify(data);
        setError(`Server Error (${err.response.status}): ${msg}`);
      } else {
        setError('Failed to connect to the backend server.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isDoctor) {
    return (
        <Layout pageTitle="New Wound Assessment" role={role}>
          <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.125rem' }}>
              Only a doctor can start a new wound assessment. If a dressing is awaiting your care, open the wound case and use "Complete Nurse Care" instead.
            </p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate(-1)}>
              <ArrowLeft size={16} /> Go Back
            </button>
          </div>
        </Layout>
    );
  }

  return (
      <Layout pageTitle="New Wound Assessment" role={role}>
        <div style={{ maxWidth: '860px', margin: '0 auto', paddingBottom: '3rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <button type="button" onClick={() => navigate(-1)} className="btn btn-secondary" style={{ padding: '0.5rem' }}>
              <ArrowLeft size={16} />
            </button>
            <div>
              <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={26} color="var(--color-primary)" /> Clinical Wound Assessment Form
              </h1>
            </div>
          </div>

          {successMsg && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#065f46', padding: '1rem 1.25rem', background: '#d1fae5', marginBottom: '1.5rem', borderRadius: '8px', border: '1px solid #6ee7b7' }}>
                <Check size={20} />
                <strong>{successMsg}</strong>
              </div>
          )}

          {error && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', color: 'var(--color-danger)', padding: '1rem 1.25rem', background: 'var(--color-danger-bg)', marginBottom: '1.5rem', borderRadius: '8px', border: '1px solid #fca5a5' }}>
                <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{error}</span>
              </div>
          )}

          <form className="card" onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', borderBottom: '1px solid var(--color-border)', paddingBottom: '1.25rem', marginBottom: '1.5rem', gap: '1.5rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '1rem', fontWeight: 600 }}>Select Patient *</label>
                <select
                    className="form-input"
                    value={selectedPatientId}
                    onChange={handlePatientChange}
                    style={{ fontWeight: 600, color: 'var(--color-primary-dark)', fontSize: '1rem' }}
                    required
                >
                  <option value="" disabled>Select a Patient...</option>
                  {patients.map(p => (
                      <option key={p.patientId} value={p.patientId}>
                        {p.patientId} - {p.firstName} {p.lastName}
                      </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '1rem', fontWeight: 600 }}>Select Target Wound Case *</label>
                <select
                    className="form-input"
                    value={selectedCaseId}
                    onChange={(e) => setSelectedCaseId(e.target.value)}
                    style={{ fontWeight: 600, color: 'var(--color-primary-dark)', fontSize: '1rem' }}
                    required
                >
                  <option value="" disabled>Select a Wound Case...</option>
                  {cases.filter(c => c.patientId === selectedPatientId).map(c => {
                    return (
                        <option key={c.id} value={c.id}>
                          {(c.woundId && /^W-\d+$/i.test(c.woundId.trim()) ? c.woundId.trim().toUpperCase() : `W-${String(c.id).padStart(3, '0')}`)} — {c.woundLocation} ({c.woundType})
                        </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label">1. Assessment date/time *</label>
                <input type="datetime-local" name="assessmentDate" className="form-input" required value={formData.assessmentDate} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">2. Wound location</label>
                <input type="text" name="woundLocation" className="form-input" value={formData.woundLocation} onChange={handleChange} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label">3. Wound type</label>
                <select name="woundType" className="form-input" value={formData.woundType} onChange={handleChange}>
                  <option value="">Select Wound Type</option>
                  <option value="Diabetic Foot Ulcer">Diabetic Foot Ulcer</option>
                  <option value="Pressure Ulcer">Pressure Ulcer</option>
                  <option value="Venous Leg Ulcer">Venous Leg Ulcer</option>
                  <option value="Arterial Ulcer">Arterial Ulcer</option>
                  <option value="Surgical Wound">Surgical Wound</option>
                  <option value="Traumatic Wound">Traumatic Wound</option>
                  <option value="Burn">Burn</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">4. Wound length (cm) *</label>
                <input type="number" step="0.1" min="-999" name="length" className="form-input" required value={formData.length} onChange={handleChange} />
                {renderComparison('length', 'cm')}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label">5. Wound width (cm) *</label>
                <input type="number" step="0.1" min="-999" name="width" className="form-input" required value={formData.width} onChange={handleChange} />
                {renderComparison('width', 'cm')}
              </div>
              <div className="form-group">
                <label className="form-label">6. Wound depth (cm)</label>
                <input type="number" step="0.1" min="-999" name="depth" className="form-input" value={formData.depth} onChange={handleChange} />
                {renderComparison('depth', 'cm')}
              </div>
              <div className="form-group">
                <label className="form-label">7. Wound area (cm²)</label>
                <input type="text" name="area" className="form-input" readOnly value={formData.area} style={{ background: '#f8fafc' }} />
                {renderComparison('area', 'cm²')}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label">8. Wound condition</label>
                <select name="woundBedCondition" className="form-input" value={formData.woundBedCondition} onChange={handleChange}>
                  <option value="">Select Condition</option>
                  <option value="Granulating">Granulating</option>
                  <option value="Epithelializing">Epithelializing</option>
                  <option value="Sloughy">Sloughy</option>
                  <option value="Necrotic/Eschar">Necrotic / Eschar</option>
                  <option value="Hypergranulating">Hypergranulating</option>
                  <option value="Clean">Clean</option>
                  <option value="Infected">Infected</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">9. Wound edges</label>
                <select name="woundEdges" className="form-input" value={formData.woundEdges} onChange={handleChange}>
                  <option value="">Select Edges</option>
                  <option value="Attached">Attached / Flat</option>
                  <option value="Unattached">Unattached</option>
                  <option value="Undermined">Undermined</option>
                  <option value="Rolled (Epibole)">Rolled (Epibole)</option>
                  <option value="Calloused">Calloused</option>
                  <option value="Macerated">Macerated</option>
                  <option value="Erythematous">Erythematous (Red)</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">10. Wound tissue type</label>
              <select name="tissueType" className="form-input" value={formData.tissueType} onChange={handleChange}>
                <option value="">Select Tissue Type</option>
                <option value="Granulation">Granulation Tissue</option>
                <option value="Epithelial">Epithelial Tissue</option>
                <option value="Slough">Slough</option>
                <option value="Eschar/Necrotic">Eschar / Necrotic Tissue</option>
                <option value="Muscle">Muscle</option>
                <option value="Bone/Tendon">Bone / Tendon</option>
                <option value="Mixed">Mixed</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label">11. Exudate amount</label>
                <select name="exudateLevel" className="form-input" value={formData.exudateLevel} onChange={handleChange}>
                  <option value="None">None</option>
                  <option value="Scant">Scant</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Large">Large</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">12. Exudate type</label>
                <select name="exudateType" className="form-input" value={formData.exudateType} onChange={handleChange}>
                  <option value="Serous">Serous</option>
                  <option value="Serosanguinous">Serosanguinous</option>
                  <option value="Sanguinous">Sanguinous</option>
                  <option value="Purulent">Purulent</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">13. Infection signs</label>
                <input type="text" name="infectionIndicators" className="form-input" value={formData.infectionIndicators} onChange={handleChange} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>14. Pain level (1-10)</span>
                  <span style={{
                    fontWeight: 800,
                    background: formData.painLevel <= 3 ? '#dcfce7' : formData.painLevel <= 7 ? '#fef08a' : '#fecaca',
                    color: formData.painLevel <= 3 ? '#166534' : formData.painLevel <= 7 ? '#854d0e' : '#991b1b',
                    padding: '0.15rem 0.6rem',
                    borderRadius: '12px',
                    fontSize: '0.85rem'
                  }}>{formData.painLevel} / 10</span>
                </label>
                <input
                    type="range"
                    min="1"
                    max="10"
                    name="painLevel"
                    style={{
                      width: '100%',
                      accentColor: formData.painLevel <= 3 ? '#22c55e' : formData.painLevel <= 7 ? '#eab308' : '#ef4444',
                      cursor: 'pointer',
                      marginTop: '0.5rem'
                    }}
                    value={formData.painLevel}
                    onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">15. Odor</label>
                <select name="odor" className="form-input" value={formData.odor} onChange={handleChange}>
                  <option value="None">None</option>
                  <option value="Mild">Mild</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Foul / Putrid">Foul / Putrid</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">16. Surrounding skin condition</label>
                <input type="text" name="periwoundCondition" className="form-input" value={formData.periwoundCondition} onChange={handleChange} />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">17. Dressing / treatment instructions for the nurse</label>
              <textarea name="treatmentDetails" className="form-input" rows="2" placeholder="What the nurse should do at the dressing change" value={formData.treatmentDetails} onChange={handleChange}></textarea>
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">18. Doctor notes</label>
              <textarea name="doctorNotes" className="form-input" rows="3" value={formData.doctorNotes} onChange={handleChange}></textarea>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginBottom: '1.5rem', padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
              After you save, this assessment waits for the nurse to perform the dressing and upload wound photos, then comes back to you to validate.
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', borderTop: '1px solid var(--color-border)', paddingTop: '1.25rem' }}>
              <button type="button" onClick={() => navigate(-1)} className="btn btn-secondary">Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Assessment'}
              </button>
            </div>
          </form>
        </div>
      </Layout>
  );
}