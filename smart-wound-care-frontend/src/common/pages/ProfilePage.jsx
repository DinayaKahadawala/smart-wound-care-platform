import { useEffect, useState } from 'react';
import { apiClient } from '../api/apiClient';
import Layout from '../components/Layout';
import ToastStack from '../components/ToastStack';
import useToasts from '../hooks/useToasts';

// Maps the UPPERCASE role stored at login (localStorage 'role') to the
// lowercase role string Layout/Sidebar/Topbar expect as a prop.
const ROLE_TO_LAYOUT_KEY = {
    RECEPTIONIST: 'receptionist',
    DOCTOR: 'doctor',
    NURSE: 'nurse',
    BRANCH_MANAGER: 'branchmanager',
    ADMINISTRATOR: 'administrator',
};

// Same pattern used by validateStaffForm() in StaffManagementPage.jsx, so
// the rules a staff member sees on their own Profile page match the rules
// an admin sees when editing that same person from Staff Management.
const PHONE_RE = /^[0-9+\-\s()]{7,15}$/;

function validateProfileForm(form) {
    if (!form.fullName.trim()) {
        return 'Full name cannot be empty.';
    }
    if (form.phone && form.phone.trim() && !PHONE_RE.test(form.phone.trim())) {
        return 'Please enter a valid phone number (digits, spaces, +, -, ( ) only, 7-15 characters).';
    }
    if (form.age !== '' && form.age !== null && form.age !== undefined) {
        const ageNum = Number(form.age);
        if (!Number.isInteger(ageNum) || ageNum < 18 || ageNum > 100) {
            return 'Age must be a whole number between 18 and 100.';
        }
    }
    return null;
}

function ProfilePage() {
    const storedRole = localStorage.getItem('role') || '';
    const layoutRole = ROLE_TO_LAYOUT_KEY[storedRole] || 'receptionist';
    const { toasts, showToast, dismissToast } = useToasts();

    const [loading, setLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({ fullName: '', phone: '', age: '' });

    const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmNewPassword: '' });

    useEffect(() => {
        (async () => {
            try {
                const res = await apiClient.getMyProfile();
                if (res?.success) {
                    setProfile(res.data);
                    setForm({
                        fullName: res.data.fullName || '',
                        phone: res.data.phone || '',
                        age: res.data.age ?? '',
                    });
                }
            } catch (err) {
                showToast({ type: 'error', title: 'Error', message: 'Failed to load your profile.' });
            } finally {
                setLoading(false);
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        const validationError = validateProfileForm(form);
        if (validationError) {
            showToast({ type: 'warning', title: 'Validation', message: validationError });
            return;
        }
        setSavingProfile(true);
        try {
            const res = await apiClient.updateMyProfile({
                fullName: form.fullName.trim(),
                phone: form.phone.trim(),
                age: form.age ? parseInt(form.age, 10) : null,
            });
            if (res?.success) {
                setProfile(res.data);
                showToast({ type: 'success', title: 'Saved', message: 'Your profile has been updated.' });
            }
        } catch (err) {
            showToast({ type: 'error', title: 'Update Failed', message: err.message });
        } finally {
            setSavingProfile(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        if (!pwForm.currentPassword || !pwForm.newPassword) {
            showToast({ type: 'warning', title: 'Validation', message: 'Please fill in all password fields.' });
            return;
        }
        if (pwForm.newPassword.length < 6) {
            showToast({ type: 'warning', title: 'Validation', message: 'New password must be at least 6 characters.' });
            return;
        }
        if (pwForm.newPassword !== pwForm.confirmNewPassword) {
            showToast({ type: 'warning', title: 'Validation', message: 'New password and confirmation do not match.' });
            return;
        }
        setSavingPassword(true);
        try {
            const res = await apiClient.changeMyPassword({
                currentPassword: pwForm.currentPassword,
                newPassword: pwForm.newPassword,
            });
            if (res?.success) {
                showToast({ type: 'success', title: 'Password Changed', message: 'Your password has been updated.' });
                setPwForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
            }
        } catch (err) {
            showToast({ type: 'error', title: 'Change Failed', message: err.message });
        } finally {
            setSavingPassword(false);
        }
    };

    return (
        <Layout pageTitle="My Profile" role={layoutRole}>
            <div className="fade-in">
                {loading ? (
                    <div style={{ padding: '2rem', color: 'var(--color-text-secondary)' }}>Loading your profile...</div>
                ) : (
                    <div className="grid-2" style={{ alignItems: 'flex-start' }}>
                        {/* Profile details */}
                        <div className="card">
                            <h3 style={{ marginBottom: '1rem' }}>Account Details</h3>
                            <form onSubmit={handleSaveProfile}>
                                <div className="form-group">
                                    <label className="form-label">Username</label>
                                    <input className="form-control" value={profile?.username || ''} disabled />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Email</label>
                                    <input className="form-control" value={profile?.email || ''} disabled />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Role</label>
                                    <input className="form-control" value={profile?.role || ''} disabled />
                                </div>
                                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
                                    Username, email and role can only be changed by an Administrator via Staff Management.
                                </p>

                                <div className="form-group">
                                    <label className="form-label">Full Name *</label>
                                    <input
                                        className="form-control"
                                        value={form.fullName}
                                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="grid-2">
                                    <div className="form-group">
                                        <label className="form-label">Phone</label>
                                        <input
                                            className="form-control"
                                            value={form.phone}
                                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Age</label>
                                        <input
                                            type="number"
                                            className="form-control"
                                            min="18"
                                            max="100"
                                            value={form.age}
                                            onChange={(e) => setForm({ ...form, age: e.target.value })}
                                        />
                                    </div>
                                </div>
                                <button className="btn btn-primary" type="submit" disabled={savingProfile}>
                                    {savingProfile ? 'Saving...' : 'Save Changes'}
                                </button>
                            </form>
                        </div>

                        {/* Change password */}
                        <div className="card">
                            <h3 style={{ marginBottom: '1rem' }}>Change Password</h3>
                            <form onSubmit={handleChangePassword}>
                                <div className="form-group">
                                    <label className="form-label">Current Password *</label>
                                    <input
                                        type="password"
                                        className="form-control"
                                        value={pwForm.currentPassword}
                                        onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">New Password * (min 6 chars)</label>
                                    <input
                                        type="password"
                                        className="form-control"
                                        value={pwForm.newPassword}
                                        onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Confirm New Password *</label>
                                    <input
                                        type="password"
                                        className="form-control"
                                        value={pwForm.confirmNewPassword}
                                        onChange={(e) => setPwForm({ ...pwForm, confirmNewPassword: e.target.value })}
                                        required
                                    />
                                </div>
                                <button className="btn btn-primary" type="submit" disabled={savingPassword}>
                                    {savingPassword ? 'Updating...' : 'Update Password'}
                                </button>
                            </form>
                        </div>
                    </div>
                )}
            </div>
            <ToastStack toasts={toasts} onDismiss={dismissToast} />
        </Layout>
    );
}

export default ProfilePage;