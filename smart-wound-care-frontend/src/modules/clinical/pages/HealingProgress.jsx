import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { TrendingDown, TrendingUp, ArrowLeft, Stethoscope, Activity, Image as ImageIcon, Calendar, User, X, CheckCircle, Clock, ShieldCheck, Check } from 'lucide-react';
import Layout from '../../../common/components/Layout';

export default function HealingProgress() {
  const role = (localStorage.getItem('role') || 'doctor').toLowerCase();
  // Only the doctor validates/signs off an assessment — and per the
  // doctor -> nurse -> doctor workflow, only once the nurse has actually
  // completed the dressing (validationStatus PENDING_VALIDATION). The
  // backend already enforces both of these (see WoundAssessmentController /
  // Service), this just keeps the UI from offering an action that would
  // fail.
  const isDoctor = role === 'doctor';
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseId, setCaseId] = useState(id || '1');
  const [allCases, setAllCases] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePreviewImage, setActivePreviewImage] = useState(null);

  // Doctor Assessment Review & Validation Workflow State (EPIC 02)
  const [validatingAssessment, setValidatingAssessment] = useState(null);
  const [doctorValidationForm, setDoctorValidationForm] = useState({
    validatedBy: 'Dr. Kasun Rajapaksha (Consultant Surgeon)',
    validationStatus: 'VALIDATED',
    validationNotes: ''
  });
  const [validationSubmitting, setValidationSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const token = localStorage.getItem('token');

  const handleDoctorValidationSubmit = async (e) => {
    e.preventDefault();
    if (!validatingAssessment) return;
    setValidationSubmitting(true);
    try {
      await axios.put(`http://localhost:8080/api/assessments/${validatingAssessment.id}/validate`, {
        validatedBy: doctorValidationForm.validatedBy.trim() || 'Dr. Kasun Rajapaksha (Consultant Surgeon)',
        validationStatus: doctorValidationForm.validationStatus || 'VALIDATED',
        validationNotes: doctorValidationForm.validationNotes.trim()
      }, { headers: { Authorization: `Bearer ${token}` } });

      setToastMsg(`Assessment #${validatingAssessment.id} successfully ${doctorValidationForm.validationStatus === 'VALIDATED' ? 'validated and approved' : 'marked for revision'}!`);
      setTimeout(() => setToastMsg(null), 4000);
      setValidatingAssessment(null);
      await fetchProgress(caseId);
    } catch (err) {
      console.error('Error validating assessment:', err);
      alert('Failed to submit doctor validation: ' + (err.response?.data?.message || err.message));
    } finally {
      setValidationSubmitting(false);
    }
  };

  useEffect(() => {
    fetchAllCases();
  }, []);

  useEffect(() => {
    if (id) {
      setCaseId(id);
    }
  }, [id]);

  useEffect(() => {
    if (caseId) {
      fetchProgress(caseId);
    }
  }, [caseId, allCases]);

  const fetchAllCases = async () => {
    try {
      const [casesRes, patientsRes] = await Promise.allSettled([
        axios.get('http://localhost:8080/api/wound-cases', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:8080/api/patients', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (casesRes.status === 'fulfilled') {
        const sorted = [...casesRes.value.data].sort((a, b) => {
          const numA = parseInt((a.woundId || '').replace(/\D/g, '') || a.id || 0, 10);
          const numB = parseInt((b.woundId || '').replace(/\D/g, '') || b.id || 0, 10);
          return numA - numB;
        });
        setAllCases(sorted);
      }
      if (patientsRes.status === 'fulfilled') setPatients(patientsRes.value.data.data);
    } catch (err) {
      console.error('Error fetching all cases:', err);
    }
  };

  const getPatientName = (patientId) => {
    const p = patients.find(pat => pat.patientId === patientId);
    return p ? `${p.firstName} ${p.lastName}` : '';
  };

  const fetchProgress = async (targetId) => {
    setLoading(true);
    try {
      const matched = allCases.find(c => String(c.id) === String(targetId));
      if (matched) setSelectedCase(matched);

      // 1. Fetch Assessments and Chart Data
      const res = await axios.get(`http://localhost:8080/api/assessments/wound/${targetId}`, { headers: { Authorization: `Bearer ${token}` } });
      const rawAssessments = res.data || [];
      setAssessments(rawAssessments);

      const formatted = rawAssessments.map(a => ({
        date: new Date(a.assessmentDate).toLocaleDateString([], { month: 'short', day: 'numeric' }),
        length: a.length,
        width: a.width,
        depth: a.depth,
        area: a.area != null ? a.area : parseFloat(((a.length || 0) * (a.width || 0)).toFixed(2)),
        pain: a.painLevel,
        tissue: a.tissueType
      }));

      setChartData(formatted);

      // 2. Fetch Photographic Wound Images (CA-02, CA-06)
      try {
        const imgRes = await axios.get(`http://localhost:8080/api/wound-images/wound/${targetId}`, { headers: { Authorization: `Bearer ${token}` } });
        setImages(imgRes.data);
      } catch (imgErr) {
        console.error('Error fetching images:', imgErr);
        setImages([]);
      }
    } catch (err) {
      console.error('Error fetching healing progress:', err);
      setChartData([]);
    } finally {
      setLoading(false);
    }
  };

  // Calculate healing reduction
  const initialArea = chartData.length > 0 ? chartData[0].area : 0;
  const currentArea = chartData.length > 0 ? chartData[chartData.length - 1].area : 0;
  const areaReduction = initialArea > 0 ? (((initialArea - currentArea) / initialArea) * 100).toFixed(1) : 0;

  // Recent Comparison Logic
  const hasMultipleAssessments = chartData.length >= 2;
  const currentAssmt = hasMultipleAssessments ? chartData[chartData.length - 1] : null;
  const prevAssmt = hasMultipleAssessments ? chartData[chartData.length - 2] : null;

  let overallStatus = "Insufficient Data";
  let statusColor = "var(--color-text-secondary)";

  if (hasMultipleAssessments) {
    const areaDiff = currentAssmt.area - prevAssmt.area;
    const percentChange = (areaDiff / prevAssmt.area) * 100;

    if (percentChange < -2) {
      overallStatus = "Improvement";
      statusColor = "#10b981"; // Green
    } else if (percentChange > 2) {
      overallStatus = "Deterioration";
      statusColor = "#ef4444"; // Red
    } else {
      overallStatus = "No significant change";
      statusColor = "#f59e0b"; // Yellow/Orange
    }
  }

  return (
      <Layout pageTitle="Healing Progress" role={role}>
        <div>
          {/* Toast Feedback Notification */}
          {toastMsg && (
              <div style={{
                padding: '0.875rem 1.25rem',
                background: '#ecfdf5',
                color: '#065f46',
                borderRadius: '8px',
                border: '1px solid #a7f3d0',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontWeight: 600,
                boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
              }}>
                <CheckCircle size={20} color="#059669" />
                <span>{toastMsg}</span>
              </div>
          )}

          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Link
                  to={selectedCase ? `/patients/${selectedCase.patientId}?caseId=${selectedCase.id}` : '/'}
                  className="btn btn-secondary"
                  style={{ padding: '0.5rem' }}
                  title="Back to Patient Case Workspace"
              >
                <ArrowLeft size={16} />
              </Link>
              <div>
                <h1 className="page-title" style={{ margin: 0 }}>Healing Progress & Visual Timeline</h1>
                <p className="page-description" style={{ margin: 0 }}>Objective measurement tracking, visual progression, and healing curves</p>
              </div>
            </div>

            {/* Case Switcher */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#fff', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
              <Activity size={18} color="var(--color-primary)" />
              <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Wound Case:</label>
              <select
                  value={caseId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCaseId(val);
                    navigate(`/progress/${val}`);
                  }}
                  style={{ border: 'none', background: 'transparent', fontWeight: 600, color: 'var(--color-primary-dark)', cursor: 'pointer', outline: 'none' }}
              >
                {allCases.map(c => {
                  return (
                      <option key={c.id} value={c.id}>
                        {(c.woundId && /^W-\d+$/i.test(c.woundId.trim()) ? c.woundId.trim().toUpperCase() : `W-${String(c.id).padStart(3, '0')}`)}: {c.woundLocation}
                      </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Case Details Badge */}
          {selectedCase && (
              <div className="card" style={{ marginBottom: '1.5rem', background: '#ffffff', borderColor: 'var(--color-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Active Wound Case</span>
                    <h2 style={{ margin: '0.25rem 0 0 0', fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary-dark)' }}>
                      {(selectedCase.woundId && /^W-\d+$/i.test(selectedCase.woundId.trim()) ? selectedCase.woundId.trim().toUpperCase() : `W-${String(selectedCase.id).padStart(3, '0')}`)}: {selectedCase.woundLocation}
                    </h2>
                    <p style={{ margin: '0.25rem 0 0 0', color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                      Patient: <strong style={{ color: 'var(--color-primary-dark)' }}>{getPatientName(selectedCase.patientId) || 'Patient'}</strong> &bull; Classification: <strong>{selectedCase.woundType}</strong> &bull; Status: {(() => {
                      const getStatusColor = (status) => {
                        const s = status ? status.toLowerCase() : '';
                        if (s === 'new' || s === 'active') return { bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd' };
                        if (s === 'under assessment') return { bg: '#f3e8ff', text: '#7e22ce', border: '#e9d5ff' };
                        if (s === 'under treatment') return { bg: '#ffedd5', text: '#c2410c', border: '#fed7aa' };
                        if (s === 'follow-up required') return { bg: '#fef9c3', text: '#a16207', border: '#fef08a' };
                        if (s === 'healing') return { bg: '#ccfbf1', text: '#0f766e', border: '#99f6e4' };
                        if (s === 'healed') return { bg: '#dcfce7', text: '#15803d', border: '#bbf7d0' };
                        return { bg: '#f1f5f9', text: '#475569', border: '#e2e8f0' };
                      };
                      const colors = getStatusColor(selectedCase.status);
                      return <span className="badge" style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}>{selectedCase.status}</span>;
                    })()}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>OVERALL AREA REDUCTION</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'flex-end', color: areaReduction > 0 ? 'var(--color-success)' : 'var(--color-danger)', fontWeight: 700, fontSize: '1.25rem' }}>
                        {areaReduction > 0 ? <TrendingDown size={20} /> : <TrendingUp size={20} />}
                        {areaReduction}%
                      </div>
                    </div>

                    {isDoctor && (
                        <Link to={`/assessment/new?caseId=${selectedCase?.id || caseId}`} className="btn btn-primary">
                          <Stethoscope size={16} /> New Assessment
                        </Link>
                    )}
                  </div>
                </div>
              </div>
          )}

          {/* Charts Grid */}
          {chartData.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <p style={{ color: 'var(--color-text-secondary)' }}>No recorded assessments found for this wound case yet.</p>
                {isDoctor && (
                    <Link to={`/assessment/new?caseId=${selectedCase?.id || caseId}`} className="btn btn-primary" style={{ marginTop: '1rem' }}>
                      <Stethoscope size={16} /> Record First Assessment
                    </Link>
                )}
              </div>
          ) : (
              <>
                {/* Comparison Table */}
                {hasMultipleAssessments && (
                    <div className="card" style={{ marginBottom: '2rem', borderLeft: `4px solid ${statusColor}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>Recent Healing Progress Tracking</h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Automated System Status:</span>
                          <span className="badge" style={{ background: `${statusColor}20`, color: statusColor, fontSize: '0.85rem', padding: '0.4rem 0.75rem', fontWeight: 700 }}>
                    {overallStatus}
                  </span>
                        </div>
                      </div>

                      <table style={{ width: '100%', textAlign: 'right', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
                        <thead>
                        <tr style={{ borderBottom: '2px solid var(--color-border)', color: 'var(--color-text-secondary)' }}>
                          <th style={{ textAlign: 'left', padding: '0.75rem 0' }}>Measurement</th>
                          <th style={{ padding: '0.75rem 1rem' }}>Previous ({prevAssmt.date})</th>
                          <th style={{ padding: '0.75rem 0' }}>Current ({currentAssmt.date})</th>
                        </tr>
                        </thead>
                        <tbody>
                        <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Length</td>
                          <td style={{ padding: '0.75rem 1rem' }}>{prevAssmt.length} cm</td>
                          <td style={{ padding: '0.75rem 0', fontWeight: 600 }}>{currentAssmt.length} cm</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Width</td>
                          <td style={{ padding: '0.75rem 1rem' }}>{prevAssmt.width} cm</td>
                          <td style={{ padding: '0.75rem 0', fontWeight: 600 }}>{currentAssmt.width} cm</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Depth</td>
                          <td style={{ padding: '0.75rem 1rem' }}>{prevAssmt.depth || 0} cm</td>
                          <td style={{ padding: '0.75rem 0', fontWeight: 600 }}>{currentAssmt.depth || 0} cm</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Area</td>
                          <td style={{ padding: '0.75rem 1rem' }}>{prevAssmt.area} cm²</td>
                          <td style={{ padding: '0.75rem 0', fontWeight: 600 }}>{currentAssmt.area} cm²</td>
                        </tr>
                        <tr>
                          <td style={{ textAlign: 'left', padding: '0.75rem 0', fontWeight: 600 }}>Pain Level</td>
                          <td style={{ padding: '0.75rem 1rem' }}>{prevAssmt.pain || 0}/10</td>
                          <td style={{ padding: '0.75rem 0', fontWeight: 600 }}>{currentAssmt.pain || 0}/10</td>
                        </tr>
                        </tbody>
                      </table>
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
                  {/* Area Reduction Chart */}
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>Wound Surface Area Reduction (cm²)</h3>
                        <small style={{ color: 'var(--color-text-secondary)' }}>Calculated Length × Width trajectory</small>
                      </div>
                      <span className="badge" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
                  Baseline: {initialArea} cm² &rarr; Current: {currentArea} cm²
                </span>
                    </div>
                    <div style={{ height: '300px', marginTop: '1rem' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--color-success)" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="var(--color-success)" stopOpacity={0.05}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="date" stroke="#64748b" />
                          <YAxis stroke="#64748b" />
                          <Tooltip />
                          <Area type="monotone" dataKey="area" name="Area (cm²)" stroke="var(--color-success)" strokeWidth={2.5} fillOpacity={1} fill="url(#colorArea)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Dimensional Breakdown Line Chart */}
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>Dimensional Progression (cm)</h3>
                        <small style={{ color: 'var(--color-text-secondary)' }}>Length, Width, and Depth changes</small>
                      </div>
                    </div>
                    <div style={{ height: '300px', marginTop: '1rem' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="date" stroke="#64748b" />
                          <YAxis stroke="#64748b" />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="length" name="Length (cm)" stroke="#0ea5e9" strokeWidth={2.5} dot={{ r: 4 }} />
                          <Line type="monotone" dataKey="width" name="Width (cm)" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
                          <Line type="monotone" dataKey="depth" name="Depth (cm)" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Detailed Assessment History Comparison Log */}
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>Assessment Chronological Comparison Log</h3>
                      <small style={{ color: 'var(--color-text-secondary)' }}>Multi-parameter clinical progression & doctor validation audit log</small>
                    </div>
                    <span className="badge" style={{ background: '#f1f5f9', color: '#475569', fontSize: '0.8rem' }}>
                Total Records: {assessments.length}
              </span>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                      <thead>
                      <tr style={{ borderBottom: '2px solid var(--color-border)', color: 'var(--color-text-secondary)', fontSize: '0.8125rem', textTransform: 'uppercase' }}>
                        <th style={{ padding: '0.75rem 0' }}>Date</th>
                        <th>L × W × D (cm)</th>
                        <th>Area (cm²)</th>
                        <th>Tissue Breakdown (100%)</th>
                        <th>Exudate</th>
                        <th>Pain (0-10)</th>
                        <th>Clinical Validation</th>
                        <th>Actions</th>
                      </tr>
                      </thead>
                      <tbody>
                      {assessments.map((a, idx) => (
                          <tr key={a.id || idx} style={{ borderBottom: '1px solid var(--color-border)', fontSize: '0.875rem' }}>
                            <td style={{ padding: '0.875rem 0', fontWeight: 600, whiteSpace: 'nowrap' }}>
                              {new Date(a.assessmentDate).toLocaleDateString()}
                              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 400 }}>
                                by {a.assessedBy || 'Doctor'}
                              </div>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {a.length} × {a.width} × {a.depth} cm
                            </td>
                            <td>
                              <strong>{a.area != null ? a.area : (a.length * a.width).toFixed(2)} cm²</strong>
                            </td>
                            <td>
                              {a.granulationPercent != null ? (
                                  <div style={{ minWidth: '160px' }}>
                                    <div style={{ height: '7px', width: '100%', display: 'flex', borderRadius: '4px', overflow: 'hidden', marginBottom: '4px', background: '#e2e8f0' }}>
                                      <div style={{ width: `${a.granulationPercent}%`, background: '#ef4444' }} title={`Granulation: ${a.granulationPercent}%`} />
                                      <div style={{ width: `${a.sloughPercent}%`, background: '#f59e0b' }} title={`Slough: ${a.sloughPercent}%`} />
                                      <div style={{ width: `${a.necroticPercent}%`, background: '#1e293b' }} title={`Necrotic: ${a.necroticPercent}%`} />
                                      <div style={{ width: `${a.epithelialPercent}%`, background: '#ec4899' }} title={`Epithelial: ${a.epithelialPercent}%`} />
                                    </div>
                                    <div style={{ fontSize: '0.725rem', color: 'var(--color-text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                      <span style={{ color: '#b91c1c', fontWeight: 600 }}>G:{a.granulationPercent}%</span>
                                      <span style={{ color: '#b45309', fontWeight: 600 }}>S:{a.sloughPercent}%</span>
                                      <span style={{ color: '#334155', fontWeight: 600 }}>N:{a.necroticPercent}%</span>
                                      <span style={{ color: '#be185d', fontWeight: 600 }}>E:{a.epithelialPercent}%</span>
                                    </div>
                                  </div>
                              ) : (
                                  <span>{a.tissueType || 'Granulation'}</span>
                              )}
                            </td>
                            <td>{a.exudateLevel || 'Moderate'}</td>
                            <td>
                        <span className="badge" style={{
                          background: (a.painLevel || 0) >= 7 ? '#fee2e2' : (a.painLevel || 0) >= 4 ? '#fef3c7' : '#e0f2fe',
                          color: (a.painLevel || 0) >= 7 ? '#991b1b' : (a.painLevel || 0) >= 4 ? '#92400e' : '#0369a1',
                          fontWeight: 600
                        }}>
                          {a.painLevel != null ? a.painLevel : 0}/10
                        </span>
                            </td>
                            <td>
                              {a.validationStatus === 'VALIDATED' ? (
                                  <div>
                            <span className="badge" style={{ background: '#dcfce7', color: '#166534', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
                              <CheckCircle size={13} /> Validated
                            </span>
                                    {a.validatedBy && (
                                        <div style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)', marginTop: '2px', whiteSpace: 'nowrap' }}>
                                          {a.validatedBy.split('(')[0].trim()}
                                        </div>
                                    )}
                                  </div>
                              ) : a.validationStatus === 'REJECTED_REVISION' ? (
                                  <div>
                            <span className="badge" style={{ background: '#fee2e2', color: '#991b1b', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
                              <X size={13} /> Revision Needed
                            </span>
                                  </div>
                              ) : (
                                  <span className="badge" style={{ background: '#fef3c7', color: '#92400e', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
                            <Clock size={13} /> Pending Doctor Review
                          </span>
                              )}
                            </td>
                            <td>
                              {!isDoctor ? (
                                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>&mdash;</span>
                              ) : a.validationStatus === 'AWAITING_CARE' ? (
                                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Awaiting nurse care</span>
                              ) : (
                                  <button
                                      onClick={() => {
                                        setValidatingAssessment(a);
                                        setDoctorValidationForm({
                                          validatedBy: a.validatedBy || 'Dr. Kasun Rajapaksha (Consultant Surgeon)',
                                          // Pre-select whatever was actually decided when just viewing a
                                          // past review; default to "Approved" for a fresh sign-off
                                          // (PENDING_VALIDATION isn't one of the two radio choices).
                                          validationStatus: (a.validationStatus === 'VALIDATED' || a.validationStatus === 'REJECTED_REVISION') ? a.validationStatus : 'VALIDATED',
                                          validationNotes: a.validationNotes || ''
                                        });
                                      }}
                                      className="btn btn-sm"
                                      style={{
                                        padding: '0.35rem 0.65rem',
                                        fontSize: '0.75rem',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.35rem',
                                        background: a.validationStatus === 'VALIDATED' ? '#f1f5f9' : 'var(--color-primary)',
                                        color: a.validationStatus === 'VALIDATED' ? 'var(--color-text-primary)' : '#ffffff',
                                        border: a.validationStatus === 'VALIDATED' ? '1px solid var(--color-border)' : 'none',
                                        borderRadius: '6px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap'
                                      }}
                                  >
                                    <ShieldCheck size={14} />
                                    {a.validationStatus === 'VALIDATED' || a.validationStatus === 'REJECTED_REVISION' ? 'View Review' : 'Doctor Sign-Off'}
                                  </button>
                              )}
                            </td>
                          </tr>
                      ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
          )}

          {/* Doctor Assessment Review & Sign-off Modal (EPIC 02) */}
          {validatingAssessment && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                backdropFilter: 'blur(5px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 9999,
                padding: '1.5rem'
              }}>
                <div className="card" style={{ maxWidth: '640px', width: '100%', background: '#ffffff', borderRadius: '12px', padding: '1.75rem', maxHeight: '90vh', overflowY: 'auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <ShieldCheck size={24} color="var(--color-primary)" />
                      <div>
                        <h3 style={{ margin: 0, color: 'var(--color-primary-dark)', fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>
                          Doctor Assessment Review & Sign-Off
                        </h3>
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                    Assessment #{validatingAssessment.id} recorded on {new Date(validatingAssessment.assessmentDate).toLocaleDateString()}
                  </span>
                      </div>
                    </div>
                    <button
                        onClick={() => setValidatingAssessment(null)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-secondary)' }}
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* Assessment Summary Box */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1rem', marginBottom: '1.25rem' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: 'var(--font-size-sm)', color: '#475569', textTransform: 'uppercase' }}>Clinical Measurement Summary</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', fontSize: '0.85rem' }}>
                      <div>
                        <span style={{ color: 'var(--color-text-secondary)' }}>Dimensions:</span>
                        <div style={{ fontWeight: 600 }}>{validatingAssessment.length} × {validatingAssessment.width} × {validatingAssessment.depth} cm</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--color-text-secondary)' }}>Calculated Area:</span>
                        <div style={{ fontWeight: 600 }}>{validatingAssessment.area != null ? validatingAssessment.area : (validatingAssessment.length * validatingAssessment.width).toFixed(2)} cm²</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--color-text-secondary)' }}>Pain Rating:</span>
                        <div style={{ fontWeight: 600 }}>{validatingAssessment.painLevel != null ? validatingAssessment.painLevel : 0}/10</div>
                      </div>
                    </div>

                    {validatingAssessment.granulationPercent != null && (
                        <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px dashed #cbd5e1' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Tissue Composition Breakdown (100% Validated):</span>
                          <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem', flexWrap: 'wrap' }}>
                            <span style={{ color: '#b91c1c', fontWeight: 600 }}>Granulation: {validatingAssessment.granulationPercent}%</span>
                            <span style={{ color: '#b45309', fontWeight: 600 }}>Slough: {validatingAssessment.sloughPercent}%</span>
                            <span style={{ color: '#334155', fontWeight: 600 }}>Necrotic: {validatingAssessment.necroticPercent}%</span>
                            <span style={{ color: '#be185d', fontWeight: 600 }}>Epithelial: {validatingAssessment.epithelialPercent}%</span>
                          </div>
                        </div>
                    )}

                    <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                      Assessed by: <strong>{validatingAssessment.assessedBy || 'Staff Nurse'}</strong> &bull; Exudate: <strong>{validatingAssessment.exudateLevel || 'Moderate'}</strong>
                    </div>
                  </div>

                  {/* Validation Form */}
                  <form onSubmit={handleDoctorValidationSubmit}>
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                      <label className="form-label">Reviewing Doctor / Specialist Name:</label>
                      <input
                          type="text"
                          className="form-input"
                          value={doctorValidationForm.validatedBy}
                          onChange={(e) => setDoctorValidationForm({ ...doctorValidationForm, validatedBy: e.target.value })}
                          required
                          placeholder="e.g. Dr. Kasun Rajapaksha (Consultant Surgeon)"
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                      <label className="form-label">Clinical Decision & Status:</label>
                      <div style={{ display: 'flex', gap: '1rem' }}>
                        <label style={{
                          flex: 1,
                          padding: '0.75rem',
                          border: `2px solid ${doctorValidationForm.validationStatus === 'VALIDATED' ? '#10b981' : 'var(--color-border)'}`,
                          borderRadius: '8px',
                          cursor: 'pointer',
                          background: doctorValidationForm.validationStatus === 'VALIDATED' ? '#ecfdf5' : '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          fontSize: '0.875rem',
                          fontWeight: 600
                        }}>
                          <input
                              type="radio"
                              name="validationStatus"
                              value="VALIDATED"
                              checked={doctorValidationForm.validationStatus === 'VALIDATED'}
                              onChange={() => setDoctorValidationForm({ ...doctorValidationForm, validationStatus: 'VALIDATED' })}
                          />
                          <Check size={16} color="#10b981" />
                          Approved / Validated
                        </label>

                        <label style={{
                          flex: 1,
                          padding: '0.75rem',
                          border: `2px solid ${doctorValidationForm.validationStatus === 'REJECTED_REVISION' ? '#ef4444' : 'var(--color-border)'}`,
                          borderRadius: '8px',
                          cursor: 'pointer',
                          background: doctorValidationForm.validationStatus === 'REJECTED_REVISION' ? '#fef2f2' : '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          fontSize: '0.875rem',
                          fontWeight: 600
                        }}>
                          <input
                              type="radio"
                              name="validationStatus"
                              value="REJECTED_REVISION"
                              checked={doctorValidationForm.validationStatus === 'REJECTED_REVISION'}
                              onChange={() => setDoctorValidationForm({ ...doctorValidationForm, validationStatus: 'REJECTED_REVISION' })}
                          />
                          <X size={16} color="#ef4444" />
                          Requires Revision
                        </label>
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                      <label className="form-label">Doctor Clinical Notes / Treatment Directives:</label>
                      <textarea
                          className="form-input"
                          rows="3"
                          value={doctorValidationForm.validationNotes}
                          onChange={(e) => setDoctorValidationForm({ ...doctorValidationForm, validationNotes: e.target.value })}
                          placeholder="Document physician clinical evaluation, wound etiology confirmation, or recommended adjustments to dressing regimen..."
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                      <button
                          type="button"
                          onClick={() => setValidatingAssessment(null)}
                          className="btn btn-secondary"
                          disabled={validationSubmitting}
                      >
                        Cancel
                      </button>
                      <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={validationSubmitting}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                      >
                        <ShieldCheck size={16} />
                        {validationSubmitting ? 'Submitting Sign-off...' : 'Confirm Doctor Validation'}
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