import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Stethoscope, Image as ImageIcon, CheckCircle, AlertCircle } from 'lucide-react';
import Layout from '../../../common/components/Layout';

// Stage 2 of the doctor -> nurse -> doctor wound-care workflow. The doctor
// has already created the assessment (measurements + dressing instructions,
// status AWAITING_CARE). The nurse lands here, reads those instructions,
// performs the dressing, uploads photos on the Wound Images page, then
// comes back here to record her notes and mark it done — which moves the
// assessment on to the doctor's validation queue (PENDING_VALIDATION).
export default function NurseCareForm() {
    const role = (localStorage.getItem('role') || 'nurse').toLowerCase();
    const { id } = useParams();
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    const [assessment, setAssessment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [nurseNotes, setNurseNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchAssessment();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const fetchAssessment = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get(`http://localhost:8080/api/assessments/${id}`, { headers: { Authorization: `Bearer ${token}` } });
            setAssessment(res.data);
        } catch (err) {
            setError('Could not load this assessment.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!nurseNotes.trim()) {
            setError('Please describe the care you performed before marking this complete.');
            return;
        }
        setSubmitting(true);
        setError(null);
        try {
            await axios.put(`http://localhost:8080/api/assessments/${id}/nurse-care`, {
                nurseId: localStorage.getItem('username') || localStorage.getItem('staffId') || 'Nurse',
                nurseNotes,
            }, { headers: { Authorization: `Bearer ${token}` } });
            navigate(`/wound-cases/${assessment.woundCaseId}`);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to mark dressing complete.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <Layout pageTitle="Complete Nurse Care" role={role}>
                <p style={{ color: 'var(--color-text-secondary)' }}>Loading assessment...</p>
            </Layout>
        );
    }

    if (!assessment) {
        return (
            <Layout pageTitle="Complete Nurse Care" role={role}>
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <p style={{ color: 'var(--color-text-secondary)' }}>{error || 'Assessment not found.'}</p>
                    <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate(-1)}>
                        <ArrowLeft size={16} /> Go Back
                    </button>
                </div>
            </Layout>
        );
    }

    if (assessment.validationStatus !== 'AWAITING_CARE') {
        return (
            <Layout pageTitle="Complete Nurse Care" role={role}>
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.05rem' }}>
                        This assessment isn't awaiting nurse care right now (current status: <strong>{assessment.validationStatus}</strong>).
                    </p>
                    <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate(`/wound-cases/${assessment.woundCaseId}`)}>
                        <ArrowLeft size={16} /> Back to Wound Case
                    </button>
                </div>
            </Layout>
        );
    }

    return (
        <Layout pageTitle="Complete Nurse Care" role={role}>
            <div style={{ maxWidth: '760px', margin: '0 auto', paddingBottom: '3rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                    <button type="button" onClick={() => navigate(-1)} className="btn btn-secondary" style={{ padding: '0.5rem' }}>
                        <ArrowLeft size={16} />
                    </button>
                    <div>
                        <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Stethoscope size={26} color="var(--color-primary)" /> Complete Dressing / Nurse Care
                        </h1>
                    </div>
                </div>

                <div className="card" style={{ marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.05rem', marginBottom: '0.75rem' }}>Doctor's Instructions</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
                        <div><strong>Location:</strong> {assessment.woundLocation || '—'}</div>
                        <div><strong>Size:</strong> {assessment.length}cm × {assessment.width}cm × {assessment.depth || 0}cm</div>
                        <div><strong>Condition:</strong> {assessment.woundBedCondition || '—'}</div>
                    </div>
                    <div style={{ padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid var(--color-border)', fontSize: '0.9rem' }}>
                        {assessment.treatmentDetails || <span style={{ color: 'var(--color-text-secondary)' }}>No specific instructions were recorded.</span>}
                    </div>
                    {assessment.doctorNotes && (
                        <div style={{ marginTop: '0.75rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                            <strong>Doctor notes:</strong> {assessment.doctorNotes}
                        </div>
                    )}
                </div>

                <Link to={`/images/${assessment.woundCaseId}`} className="btn btn-secondary" style={{ marginBottom: '1.5rem', display: 'inline-flex' }}>
                    <ImageIcon size={16} /> Upload Wound Photos First
                </Link>

                {error && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', color: 'var(--color-danger)', padding: '1rem 1.25rem', background: 'var(--color-danger-bg)', marginBottom: '1.5rem', borderRadius: '8px', border: '1px solid #fca5a5' }}>
                        <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{error}</span>
                    </div>
                )}

                <form className="card" onSubmit={handleSubmit}>
                    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                        <label className="form-label">Nurse notes — describe the care you performed *</label>
                        <textarea
                            className="form-input"
                            rows="4"
                            required
                            placeholder="e.g. Cleaned wound with saline, applied foam dressing per instructions, patient tolerated well."
                            value={nurseNotes}
                            onChange={(e) => setNurseNotes(e.target.value)}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                        <button type="button" onClick={() => navigate(-1)} className="btn btn-secondary">Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            <CheckCircle size={16} /> {submitting ? 'Saving...' : 'Mark Dressing Complete'}
                        </button>
                    </div>
                </form>
            </div>
        </Layout>
    );
}