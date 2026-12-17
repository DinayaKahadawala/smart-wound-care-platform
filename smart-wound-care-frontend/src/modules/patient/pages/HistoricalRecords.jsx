import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { getMedicalHistory, getConsultations } from '../api/patientApi';
import { getTabsForRole } from '../../../common/utils/roleTabs';

function HistoricalRecords({ role }) {
    const { patientId } = useParams();
    const location = useLocation();
    const [timeline, setTimeline] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchAll();
    }, [patientId]);

    const fetchAll = async () => {
        setLoading(true);
        try {
            const [historyRes, consultRes] = await Promise.all([
                getMedicalHistory(patientId),
                getConsultations(patientId),
            ]);

            const historyEvents = historyRes.data.data.map((h) => ({
                type: 'Medical History Update',
                date: h.createdAt,
                by: h.recordedBy,
                summary: [
                    h.bloodType && `Blood Type: ${h.bloodType}`,
                    h.chronicDiseases && `Chronic: ${h.chronicDiseases}`,
                    h.allergies && `Allergies: ${h.allergies}`,
                ].filter(Boolean).join(' | ') || 'Medical history recorded',
            }));

            const consultEvents = consultRes.data.data
                .filter((c) => !c.isArchived)
                .map((c) => ({
                    type: 'Consultation',
                    date: c.consultationDate,
                    by: c.doctorName,
                    summary: c.diagnosis || c.clinicalObservations || 'Consultation recorded',
                }));

            const combined = [...historyEvents, ...consultEvents].sort(
                (a, b) => new Date(b.date) - new Date(a.date)
            );

            setTimeline(combined);
        } catch (err) {
            setError('Failed to load historical records');
        } finally {
            setLoading(false);
        }
    };

    const tabs = getTabsForRole(role, patientId);

    return (
        <Layout pageTitle="Historical Records" role={role}>
            <Link to={`/${role}/patients`} style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>&lt; Back to Patients</Link>

            <div className="tabs" style={{ marginTop: '10px' }}>
                {tabs.map((t) => (
                    <Link key={t.path} to={t.path} className={`tab-item ${location.pathname === t.path ? 'active' : ''}`}>
                        {t.label}
                    </Link>
                ))}
            </div>

            <h2 style={{ marginBottom: '4px' }}>Patient History Timeline</h2>
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
                Combined view of medical history updates and consultations, most recent first.
            </p>

            <ErrorMessage message={error} />
            {loading && <Loader />}

            {!loading && timeline.length === 0 && (
                <p style={{ color: 'var(--color-text-secondary)' }}>No historical records yet.</p>
            )}

            {!loading && timeline.map((event, i) => (
                <div className="card" key={i} style={{ marginBottom: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{
                fontSize: '11px', fontWeight: 600, color: 'var(--color-primary)',
                backgroundColor: 'var(--color-primary-light)', padding: '3px 9px', borderRadius: '999px',
            }}>
              {event.type}
            </span>
                        <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
              {new Date(event.date).toLocaleDateString()} &middot; {event.by || 'Unknown'}
            </span>
                    </div>
                    <p style={{ fontSize: '13px' }}>{event.summary}</p>
                </div>
            ))}
        </Layout>
    );
}

export default HistoricalRecords;