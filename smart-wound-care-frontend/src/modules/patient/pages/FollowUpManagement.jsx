import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import Layout from '../../../common/components/Layout';
import Badge from '../../../common/components/Badge';
import ErrorMessage from '../../../common/components/ErrorMessage';
import { createFollowUp, getFollowUps } from '../api/patientApi';
import { getTabsForRole } from '../../../common/utils/roleTabs';
import { deleteFollowUp } from '../api/patientApi';

const badgeType = (status) => {
    if (status === 'COMPLETED') return 'success';
    if (status === 'MISSED') return 'danger';
    if (status === 'SCHEDULED') return 'info';
    return 'warning';
};

function FollowUpManagement({ role }) {
    const { patientId } = useParams();
    const location = useLocation();
    const [followUps, setFollowUps] = useState([]);
    const [error, setError] = useState('');
    const [form, setForm] = useState({ reason: '', dueDate: '', notes: '' });

    // Real logged-in doctor, set by StaffLogin on sign-in.
    const doctorId = localStorage.getItem('staffId') || '';
    const currentDoctorName = localStorage.getItem('username') || 'Doctor';

    useEffect(() => {
        fetchFollowUps();
    }, [patientId]);

    const fetchFollowUps = async () => {
        try {
            const res = await getFollowUps(patientId);
            setFollowUps(res.data.data);
        } catch (err) {
            setError('Failed to load follow-ups');
        }
    };

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await createFollowUp(patientId, { ...form, createdBy: currentDoctorName, doctorId });
            setForm({ reason: '', dueDate: '', notes: '' });
            fetchFollowUps();
        } catch (err) {
            setError('Failed to create follow-up');
        }
    };

    const handleDelete = async (followUpId) => {
        if (!window.confirm('Delete this follow-up requirement? This cannot be undone.')) return;
        try {
            await deleteFollowUp(patientId, followUpId);
            fetchFollowUps();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete follow-up');
        }
    };

    const tabs = getTabsForRole(role, patientId);

    return (
        <Layout pageTitle="Follow-Up Management" role={role}>
            <Link to={`/${role}/patients`} style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>&lt; Back to Patients</Link>

            <div className="tabs" style={{ marginTop: '10px' }}>
                {tabs.map((t) => (
                    <Link key={t.path} to={t.path} className={`tab-item ${location.pathname === t.path ? 'active' : ''}`}>
                        {t.label}
                    </Link>
                ))}
            </div>

            <h2 style={{ marginBottom: '4px' }}>Follow-Ups - {patientId}</h2>
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
                Record a follow-up requirement. Created by: {currentDoctorName}
            </p>

            <ErrorMessage message={error} />

            <div className="card" style={{ marginBottom: '16px' }}>
                <form onSubmit={handleSubmit}>
                    <div className="form-group" style={{ marginBottom: '12px' }}>
                        <label>Reason</label>
                        <input className="input" name="reason" value={form.reason} onChange={handleChange} placeholder="e.g. Review wound healing" required />
                    </div>
                    <div className="form-group" style={{ marginBottom: '12px' }}>
                        <label>Recommended / Due Date</label>
                        <input className="input" type="date" name="dueDate" value={form.dueDate} onChange={handleChange} required />
                    </div>
                    <div className="form-group" style={{ marginBottom: '12px' }}>
                        <label>Notes</label>
                        <input className="input" name="notes" value={form.notes} onChange={handleChange} placeholder="Instructions or information for this follow-up" />
                    </div>
                    <button className="btn btn-primary" type="submit">Create Follow-Up</button>
                </form>
            </div>

            <table className="table">
                <thead>
                <tr>
                    <th>Reason</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th>Created By</th>
                    <th>Action</th>
                </tr>
                </thead>
                <tbody>
                {followUps.map((f) => (
                    <tr key={f.id}>
                        <td>{f.reason}</td>
                        <td>{f.dueDate}</td>
                        <td><Badge text={f.status} type={badgeType(f.status)} /></td>
                        <td>{f.notes || '-'}</td>
                        <td>{f.createdBy || '-'}</td>
                        <td>
                            {f.status === 'PENDING' && (
                                <button className="btn btn-secondary" onClick={() => handleDelete(f.id)}>Delete</button>
                            )}
                        </td>
                    </tr>
                ))}
                </tbody>
            </table>

            {followUps.length === 0 && (
                <p style={{ color: 'var(--color-text-secondary)', marginTop: '12px' }}>No follow-ups recorded yet.</p>
            )}
        </Layout>
    );
}

export default FollowUpManagement;