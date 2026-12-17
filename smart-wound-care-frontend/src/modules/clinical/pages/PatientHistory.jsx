import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { User, Activity, FileText, Image as ImageIcon, Stethoscope, ChevronRight, FileClock, ShieldCheck } from 'lucide-react';
import Layout from '../../../common/components/Layout';
import { AuthImage } from '../../../common/utils/authImage';

export default function PatientHistory() {
  const role = (localStorage.getItem('role') || 'doctor').toLowerCase();
  const { patientId } = useParams();
  const navigate = useNavigate();

  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(patientId || '');
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [timelineEvents, setTimelineEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    if (patientId) {
      setSelectedPatientId(patientId);
    }
  }, [patientId]);

  useEffect(() => {
    if (selectedPatientId) {
      const p = patients.find(pat => pat.patientId === selectedPatientId);
      setSelectedPatient(p);
      fetchHistory(selectedPatientId);
    } else {
      setTimelineEvents([]);
    }
  }, [selectedPatientId, patients]);

  const fetchPatients = async () => {
    try {
      const res = await axios.get(`http://localhost:8080/api/patients?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
      setPatients(res.data.data);
      if (res.data.data.length > 0 && !selectedPatientId) {
        setSelectedPatientId(res.data.data[0].patientId);
      }

    } catch (err) {
      console.error('Error fetching patients:', err);
    }
  };

  const fetchHistory = async (id) => {
    setLoading(true);
    try {
      // 1. Fetch all cases for the patient
      const casesRes = await axios.get(`http://localhost:8080/api/wound-cases/patient/${id}?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
      const cases = casesRes.data;

      let allEvents = [];

      if (cases.length === 0) {
        const baseDate = new Date();
        allEvents.push({
          type: 'CASE_OPENED',
          date: baseDate,
          title: `Wound Case Registered`,
          description: `No wound case has been registered for this patient yet.`,
          caseInfo: { label: 'N/A', location: 'N/A' }
        });
        allEvents.push({
          type: 'ASSESSMENT',
          date: new Date(baseDate.getTime() + 1000),
          title: `Clinical Assessment`,
          description: `No clinical assessments have been recorded for this patient yet.`,
          details: null,
          caseInfo: { label: 'N/A', location: 'N/A' }
        });
        allEvents.push({
          type: 'IMAGE_GROUP',
          date: new Date(baseDate.getTime() + 2000),
          title: `Photographic Record`,
          description: `No photographic records have been uploaded for this patient yet.`,
          images: [],
          caseInfo: { label: 'N/A', location: 'N/A' }
        });
      }

      // 2. Fetch data for each case
      for (const woundCase of cases) {
        const caseLabel = woundCase.woundId || `W-${woundCase.id}`;
        const caseInfo = { id: woundCase.id, label: caseLabel, location: woundCase.woundLocation };

        // Add case creation event
        allEvents.push({
          type: 'CASE_OPENED',
          date: new Date(woundCase.createdDate || new Date().toISOString()),
          title: `Wound Case Registered`,
          description: `Location: ${woundCase.woundLocation} | Type: ${woundCase.woundType}`,
          caseInfo
        });

        // Fetch Assessments
        let hasAssessments = false;
        try {
          const assmtRes = await axios.get(`http://localhost:8080/api/assessments/wound/${woundCase.id}?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
          if (assmtRes.data && assmtRes.data.length > 0) {
            hasAssessments = true;
            assmtRes.data.forEach(assmt => {
              allEvents.push({
                type: 'ASSESSMENT',
                date: new Date(assmt.assessmentDate),
                title: `Clinical Assessment`,
                description: `Size: ${assmt.length}x${assmt.width}x${assmt.depth}cm | Area: ${assmt.area != null ? assmt.area : (assmt.length * assmt.width).toFixed(2)} cm² | Exudate: ${assmt.exudateLevel || 'None'}`,
                details: assmt,
                caseInfo
              });
            });
          }
        } catch (e) {
          console.error('Error fetching assessments for case', woundCase.id, e);
        }

        if (!hasAssessments) {
          const baseDate = new Date(woundCase.createdDate || new Date().toISOString());
          allEvents.push({
            type: 'ASSESSMENT',
            date: new Date(baseDate.getTime() + 1000), // Add 1 sec for predictable sorting
            title: `Clinical Assessment`,
            description: `No clinical assessments have been recorded for this wound case yet.`,
            details: null,
            caseInfo
          });
        }

        // Fetch Images (nurse auth)
        let hasImages = false;
        try {
          const imgRes = await axios.get(`http://localhost:8080/api/wound-images/wound/${woundCase.id}?t=${new Date().getTime()}`, { headers: { Authorization: `Bearer ${token}` } });
          if (imgRes.data && imgRes.data.length > 0) {
            hasImages = true;
            const sortedImg = imgRes.data.sort((a, b) => new Date(a.uploadDate) - new Date(b.uploadDate)); // Ascending (oldest first)

            allEvents.push({
              type: 'IMAGE_GROUP',
              date: new Date(sortedImg[sortedImg.length - 1].uploadDate), // Use latest date for timeline sorting
              title: `Photographic Record`,
              description: `Progress tracking photos of the wound.`,
              images: sortedImg,
              caseInfo
            });
          }
        } catch (e) {
          console.error('Error fetching images for case', woundCase.id, e);
        }

        if (!hasImages) {
          const baseDate = new Date(woundCase.createdDate || new Date().toISOString());
          allEvents.push({
            type: 'IMAGE_GROUP',
            date: new Date(baseDate.getTime() + 2000), // Add 2 secs for predictable sorting
            title: `Photographic Record`,
            description: `No photographic records have been uploaded for this wound case yet.`,
            images: [],
            caseInfo
          });
        }
      }

      // 3. Sort chronologically (newest first)
      allEvents.sort((a, b) => b.date - a.date);
      setTimelineEvents(allEvents);

    } catch (err) {
      console.error('Error fetching patient history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePatientChange = (e) => {
    const newId = e.target.value;
    navigate(`/history/${newId}`);
  };

  const getEventIcon = (type) => {
    switch(type) {
      case 'CASE_OPENED': return <Activity size={18} color="#0369a1" />;
      case 'CASE_CLOSED': return <ShieldCheck size={18} color="#15803d" />;
      case 'ASSESSMENT': return <Stethoscope size={18} color="#7e22ce" />;
      case 'TREATMENT': return <FileText size={18} color="#c2410c" />;
      case 'IMAGE':
      case 'IMAGE_GROUP': return <ImageIcon size={18} color="#0f766e" />;
      default: return <FileClock size={18} color="#475569" />;
    }
  };

  const getEventColorStyle = (type) => {
    switch(type) {
      case 'CASE_OPENED': return { bg: '#e0f2fe', border: '#bae6fd' };
      case 'CASE_CLOSED': return { bg: '#dcfce7', border: '#bbf7d0' };
      case 'ASSESSMENT': return { bg: '#f3e8ff', border: '#e9d5ff' };
      case 'TREATMENT': return { bg: '#ffedd5', border: '#fed7aa' };
      case 'IMAGE':
      case 'IMAGE_GROUP': return { bg: '#ccfbf1', border: '#99f6e4' };
      default: return { bg: '#f1f5f9', border: '#e2e8f0' };
    }
  };

  return (
      <Layout pageTitle="Patient Wound History" role={role}>
        <div>
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 className="page-title" style={{ marginBottom: '0.25rem' }}>Patient Wound History</h1>
              <p className="page-description">Comprehensive chronological timeline of all clinical events</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <button onClick={() => window.print()} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}>
                <FileText size={16} /> Download Final Report
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <User size={18} color="var(--color-primary)" />
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Select Patient:</label>
                <select
                    value={selectedPatientId}
                    onChange={handlePatientChange}
                    style={{ border: 'none', background: 'transparent', fontWeight: 600, color: 'var(--color-primary-dark)', cursor: 'pointer', outline: 'none' }}
                >
                  <option value="" disabled>Select a Patient...</option>
                  {patients.map(p => (
                      <option key={p.patientId} value={p.patientId}>
                        {p.patientId} - {p.firstName} {p.lastName}
                      </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {loading ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <p style={{ color: 'var(--color-text-secondary)' }}>Compiling chronological clinical history...</p>
              </div>
          ) : timelineEvents.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <p style={{ color: 'var(--color-text-secondary)' }}>No historical clinical records found for this patient.</p>
              </div>
          ) : (
              <div className="card" style={{ background: '#ffffff', position: 'relative' }}>
                {/* Vertical Timeline Line */}
                <div style={{ position: 'absolute', top: '2rem', bottom: '2rem', left: '42px', width: '2px', background: '#e2e8f0' }}></div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {timelineEvents.map((event, idx) => {
                    const styles = getEventColorStyle(event.type);
                    return (
                        <div key={idx} style={{ display: 'flex', gap: '1.25rem', position: 'relative', zIndex: 1 }}>
                          {/* Timeline Icon */}
                          <div style={{
                            width: '36px', height: '36px', borderRadius: '50%', background: styles.bg, border: `2px solid ${styles.border}`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '0.25rem',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                          }}>
                            {getEventIcon(event.type)}
                          </div>

                          {/* Event Content */}
                          <div className="timeline-content-card" style={{ flex: 1, border: `1px solid ${styles.border}`, borderRadius: '8px', padding: '1rem', background: '#f8fafc', transition: 'all 0.2s' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <h3 style={{ margin: 0, fontSize: 'var(--font-size-md', color: 'var(--primary-dark)' }}>{event.title}</h3>
                                <span className="badge" style={{ background: '#f1f5f9', color: '#475569', fontSize: '0.7rem' }}>
                          Case: {event.caseInfo.label}
                        </span>
                              </div>
                              <div style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                <FileClock size={14} />
                                {event.date.toLocaleString()}
                              </div>
                            </div>

                            <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--color-text-primary)', lineHeight: '1.5' }}>
                              {event.description}
                            </p>

                            {/* Specific Details Rendering */}
                            {event.type === 'IMAGE' && event.details && event.details.imageUrl && (
                                <div style={{ marginTop: '0.75rem', borderRadius: '6px', overflow: 'hidden', border: '1px solid #e2e8f0', maxWidth: '300px' }}>
                                  {/* This endpoint requires a staff JWT (see WoundImageController),
                                      which a plain <img src> request can never attach — it was
                                      getting a 403 and silently hiding itself on every load. AuthImage
                                      fetches the bytes with the Authorization header via axios and
                                      hands the browser a blob: URL instead. */}
                                  <AuthImage src={`/api/wound-images/file/${event.details.imageUrl.split('/').pop()}`} alt="Wound" style={{ width: '100%', height: 'auto', display: 'block' }} />
                                </div>
                            )}

                            {event.type === 'IMAGE_GROUP' && event.images && event.images.length > 0 && (
                                <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                                  {event.images.map((img, idx) => (
                                      <div key={idx} style={{ background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                                        <div style={{ padding: '0.5rem', borderBottom: '1px solid #e2e8f0', fontSize: '0.8rem', fontWeight: 600, color: '#334155', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                          <span>Week {idx + 1}</span>
                                          <span style={{ color: '#64748b', fontSize: '0.7rem' }}>{new Date(img.uploadDate).toLocaleDateString()}</span>
                                        </div>
                                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9' }}>
                                          {img.imageUrl ? (
                                              // Same fix as above: AuthImage fetches with the staff JWT
                                              // instead of a bare <img src> that Spring Security rejects.
                                              // It already renders its own failure state internally, so
                                              // the manual onError/"Image Error" sibling toggle is gone.
                                              <AuthImage src={`/api/wound-images/file/${img.imageUrl.split('/').pop()}`} alt={`Week ${idx + 1}`} style={{ width: '100%', height: '160px', objectFit: 'cover', display: 'block' }} />
                                          ) : (
                                              <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>No Image</div>
                                          )}
                                        </div>
                                        {img.description && (
                                            <div style={{ padding: '0.6rem', fontSize: '0.75rem', color: '#475569', borderTop: '1px solid #e2e8f0', background: '#fff' }}>
                                              {img.description}
                                            </div>
                                        )}
                                      </div>
                                  ))}
                                </div>
                            )}

                            {event.type === 'ASSESSMENT' && event.details && event.details.doctorNotes && (
                                <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: '#fff', borderRadius: '6px', borderLeft: '3px solid #7e22ce' }}>
                                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 600, marginBottom: '2px' }}>Doctor Notes:</span>
                                  <span style={{ fontSize: '0.85rem' }}>{event.details.doctorNotes}</span>
                                </div>
                            )}

                            {event.type === 'TREATMENT' && event.details && event.details.additionalInstructions && (
                                <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: '#fff', borderRadius: '6px', borderLeft: '3px solid #c2410c' }}>
                                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 600, marginBottom: '2px' }}>Instructions:</span>
                                  <span style={{ fontSize: '0.85rem' }}>{event.details.additionalInstructions}</span>
                                </div>
                            )}
                          </div>
                        </div>
                    );
                  })}
                </div>
              </div>
          )}
        </div>
      </Layout>
  );
}