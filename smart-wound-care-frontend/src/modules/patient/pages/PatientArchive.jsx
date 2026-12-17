import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Avatar from '../../../common/components/Avatar';
import Loader from '../../../common/components/Loader';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { getAllActivePatients, getArchivedPatients, archivePatient, reactivatePatient } from '../api/patientApi';

function PatientArchive({ role = 'branchmanager' }) {
    const [activeList, setActiveList] = useState([]);
    const [archivedList, setArchivedList] = useState([]);
    const [showArchived, setShowArchived] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchAll();
    }, []);

    const fetchAll = async () => {
        setLoading(true);
        try {
            const [activeRes, archivedRes] = await Promise.all([
                getAllActivePatients(),
                getArchivedPatients(),
            ]);
            setActiveList(activeRes.data.data);
            setArchivedList(archivedRes.data.data);
        } catch (err) {
            setError('Failed to load patients');
        } finally {
            setLoading(false);
        }
    };

    const handleArchive = async (patientId) => {
        if (!window.confirm('Archive this patient? They will be hidden from active lists but retained for history.')) return;
        try {
            await archivePatient(patientId);
            fetchAll();
        } catch (err) {
            setError('Failed to archive patient');
        }
    };

    const handleReactivate = async (patientId) => {
        try {
            await reactivatePatient(patientId);
            fetchAll();
        } catch (err) {
            setError('Failed to reactivate patient');
        }
    };

    const list = showArchived ? archivedList : activeList;

    return (
        <Layout pageTitle="Patient Records" role={role}>
            <div className="form-header">
                <h2>{showArchived ? 'Archived Patients' : 'Active Patients'}</h2>
                <button className="btn btn-secondary" onClick={() => setShowArchived(!showArchived)}>
                    {showArchived ? 'View Active' : 'View Archived'}
                </button>
            </div>

            <ErrorMessage message={error} />
            {loading && <Loader />}

            {!loading && (
                <div className="card">
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Patient Name</th>
                            <th>Patient ID</th>
                            <th>Phone Number</th>
                            <th>Registered</th>
                            <th>Action</th>
                        </tr>
                        </thead>
                        <tbody>
                        {list.map((p) => (
                            <tr key={p.patientId}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <Avatar name={`${p.firstName} ${p.lastName}`} size={30} />
                                        <span>{p.firstName} {p.lastName}</span>
                                    </div>
                                </td>
                                <td>#{p.patientId}</td>
                                <td>{p.contactNumber}</td>
                                <td>{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '-'}</td>
                                <td>
                                    {showArchived ? (
                                        <button className="btn btn-secondary" onClick={() => handleReactivate(p.patientId)}>Reactivate</button>
                                    ) : (
                                        <button className="btn btn-secondary" onClick={() => handleArchive(p.patientId)}>Archive</button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>

                    {list.length === 0 && (
                        <p style={{ color: 'var(--color-text-secondary)', marginTop: '12px' }}>
                            {showArchived ? 'No archived patients.' : 'No active patients found.'}
                        </p>
                    )}
                </div>
            )}
        </Layout>
    );
}

export default PatientArchive;