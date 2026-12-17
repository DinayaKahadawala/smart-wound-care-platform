import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, ShieldCheck, XCircle, CheckCircle, AlertCircle, Image as ImageIcon } from 'lucide-react';
import Layout from '../../../common/components/Layout';
import { AuthImage, openAuthImage } from '../../../common/utils/authImage';

// Stage 3: the doctor reviews everything the nurse did — her notes, the
// original measurements/instructions, and the uploaded wound photos — and
// either validates the assessment or rejects it for revision (which sends
// it back to AWAITING_CARE so the nurse can redo the dressing).
export default function AssessmentValidation() {
    const role = (localStorage.getItem('role') || 'doctor').toLowerCase();
    const { id } = useParams();
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    const [assessment, setAssessment] = useState(null);
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [validationNotes, setValidationNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get(`http://localhost:8080/api/assessments/${id}`, { headers: { Authorization: `Bearer ${token}` } });
            setAssessment(res.data);
            if (res.data?.woundCaseId) {
                try {
                    const imgRes = await axios.get(`http://localhost:8080/api/wound-images/wound/${res.data.woundCaseId}`, { headers: { Authorization: `Bearer ${token}` } });
                    setImages(imgRes.data || []);
                } catch (imgErr) {
                    console.error('Failed to load wound images:', imgErr);
                }
            }
        } catch (err) {
            setError('Could not load this assessment.');
        } finally {
            setLoading(false);
        }
    };

    const submitValidation = async (outcome) => {
        if (outcome === 'REJECTED_REVISION' && !validationNotes.trim()) {
            setError('Please explain what needs to be redone before rejecting.');
            return;
        }
        setSubmitting(true);
        setError(null);
        try {
            await axios.put(`http://localhost:8080/api/assessments/${id}/validate`, {
                validatedBy: localStorage.getItem('username') || localStorage.getItem('staffId') || 'Doctor',
                validationStatus: outcome,
                validationNotes,
            }, { headers: { Authorization: `Bearer ${token}` } });
            navigate(`/wound-cases/${assessment.woundCaseId}`);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit validation.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <Layout pageTitle="Validate Assessment" role={role}>
                <p style={{ color: 'var(--color-text-secondary)' }}>Loading assessment...</p>
            </Layout>
        );
    }

    if (!assessment) {
        return (
            <Layout pageTitle="Validate Assessment" role={role}>
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <p style={{ color: 'var(--color-text-secondary)' }}>{error || 'Assessment not found.'}</p>
                    <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate(-1)}>
                        <ArrowLeft size={16} /> Go Back
                    </button>
                </div>
            </Layout>
        );
    }

    if (assessment.validationStatus !== 'PENDING_VALIDATION') {
        return (
            <Layout pageTitle="Validate Assessment" role={role}>
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.05rem' }}>
                        This assessment isn't pending validation right now (current status: <strong>{assessment.validationStatus}</strong>).
                    </p>
                    <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate(`/wound-cases/${assessment.woundCaseId}`)}>
                        <ArrowLeft size={16} /> Back to Wound Case
                    </button>
                </div>
            </Layout>
        );
    }

    return (
        <Layout pageTitle="Validate Assessment" role={role}>
            <div style={{ maxWidth: '860px', margin: '0 auto', paddingBottom: '3rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                    <button type="button" onClick={() => navigate(-1)} className="btn btn-secondary" style={{ padding: '0.5rem' }}>
                        <ArrowLeft size={16} />
                    </button>
                    <div>
                        <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <ShieldCheck size={26} color="var(--color-primary)" /> Validate Wound Assessment
                        </h1>
                    </div>
                </div>

                <div className="card" style={{ marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.05rem', marginBottom: '0.75rem' }}>Assessment (recorded by the doctor)</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
                        <div><strong>Location:</strong> {assessment.woundLocation || '—'}</div>
                        <div><strong>Size:</strong> {assessment.length}cm × {assessment.width}cm × {assessment.depth || 0}cm</div>
                        <div><strong>Condition:</strong> {assessment.woundBedCondition || '—'}</div>
                    </div>
                    <div style={{ fontSize: '0.875rem' }}>
                        <strong>Instructions given to nurse:</strong> {assessment.treatmentDetails || '—'}
                    </div>
                </div>

                <div className="card" style={{ marginBottom: '1.5rem', borderLeft: '4px solid var(--color-primary)' }}>
                    <h2 style={{ fontSize: '1.05rem', marginBottom: '0.75rem' }}>Nurse Care</h2>
                    <div style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                        <strong>Performed by:</strong> {assessment.nurseId || 'Unknown'}
                    </div>
                    <div style={{ padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid var(--color-border)', fontSize: '0.9rem' }}>
                        {assessment.nurseNotes || <span style={{ color: 'var(--color-text-secondary)' }}>No notes recorded.</span>}
                    </div>
                </div>

                <div className="card" style={{ marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.05rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <ImageIcon size={18} /> Wound Photos ({images.length})
                    </h2>
                    {images.length === 0 ? (
                        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>No images uploaded for this case yet.</p>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.75rem' }}>
                            {images.map((img) => (
                                <AuthImage
                                    key={img.id}
                                    src={img.imageUrl}
                                    alt={img.description}
                                    style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '6px', cursor: 'pointer', border: '1px solid var(--color-border)' }}
                                    onClick={() => openAuthImage(img.imageUrl)}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {error && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', color: 'var(--color-danger)', padding: '1rem 1.25rem', background: 'var(--color-danger-bg)', marginBottom: '1.5rem', borderRadius: '8px', border: '1px solid #fca5a5' }}>
                        <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{error}</span>
                    </div>
                )}

                <div className="card">
                    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                        <label className="form-label">Validation notes {'(required if rejecting)'}</label>
                        <textarea
                            className="form-input"
                            rows="3"
                            placeholder="e.g. Looks good, continue current dressing regimen. Or: redo with more coverage on the lateral edge."
                            value={validationNotes}
                            onChange={(e) => setValidationNotes(e.target.value)}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                        <button type="button" onClick={() => submitValidation('REJECTED_REVISION')} className="btn btn-secondary" disabled={submitting} style={{ color: '#ef4444' }}>
                            <XCircle size={16} /> Reject for Revision
                        </button>
                        <button type="button" onClick={() => submitValidation('VALIDATED')} className="btn btn-primary" disabled={submitting}>
                            <CheckCircle size={16} /> {submitting ? 'Saving...' : 'Validate'}
                        </button>
                    </div>
                </div>
            </div>
        </Layout>
    );
}