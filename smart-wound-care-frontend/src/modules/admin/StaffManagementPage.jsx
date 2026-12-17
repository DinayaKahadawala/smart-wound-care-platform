import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../common/api/apiClient';
import { useAuth } from '../../common/context/AuthContext';
import Modal from '../../common/components/Modal';

export default function StaffManagementPage({ onShowToast }) {
  const { hasRole, user } = useAuth();
  const isAdmin = hasRole(['ADMIN', 'ADMINISTRATOR']);

  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [staffToDeactivate, setStaffToDeactivate] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const initialForm = {
    fullName: '',
    username: '',
    email: '',
    phone: '',
    age: '',
    role: 'DOCTOR',
    password: '',
    confirmPassword: '',
  };
  const [formData, setFormData] = useState(initialForm);

  // Pagination state
  const PAGE_SIZE = 5;
  const [currentPage, setCurrentPage] = useState(1);

  const fetchStaff = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const res = await apiClient.getStaffList({
        role: roleFilter || undefined,
        active: statusFilter !== '' ? statusFilter : undefined,
      });
      if (res?.success) {
        setStaffList(res.data || []);
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Error', message: 'Failed to load staff accounts.' });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, roleFilter, statusFilter, onShowToast]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  // Reset to first page when search query or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, roleFilter, statusFilter]);

  if (!isAdmin) {
    return (
        <div className="card fade-in" style={{ textAlign: 'center', padding: '3.5rem', marginTop: '2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔒</div>
          <h2 style={{ color: '#dc2626', marginBottom: '0.5rem', fontSize: '1.5rem' }}>Access Denied (403 Forbidden)</h2>
          <p style={{ color: '#64748b', maxWidth: '450px', margin: '0 auto 1.5rem', lineHeight: 1.5 }}>
            You do not have administrative privileges to access Staff Account Management. This section is restricted to authorized Administrators only.
          </p>
        </div>
    );
  }

  // ===== Shared validation helpers =====
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const USERNAME_RE = /^[a-zA-Z0-9._-]{3,50}$/;
  const PHONE_RE = /^[0-9]{10}$/;
  const NAME_RE = /^[A-Za-z\s'-]+$/;

  // Returns an error message string, or null if the shared fields are valid.
  // `opts.requirePassword` distinguishes create (password required) from
  // edit (password optional — blank means "leave unchanged").
  const validateStaffForm = (data, opts = {}) => {
    if (!data.fullName.trim()) return 'Full name is required.';
    if (data.fullName.trim().length < 2) return 'Full name looks too short.';
    if (!NAME_RE.test(data.fullName.trim())) return 'Full name can only contain letters.';

    if (!data.username.trim()) return 'Username is required.';
    if (!USERNAME_RE.test(data.username.trim())) {
      return 'Username must be 3-50 characters: letters, numbers, dot, underscore or hyphen only.';
    }

    if (!data.email.trim()) return 'Email address is required.';
    if (!EMAIL_RE.test(data.email.trim())) return 'Please enter a valid email address.';

    if (data.phone && data.phone.trim() && !PHONE_RE.test(data.phone.trim())) {
      return 'Phone number must be exactly 10 digits.';
    }

    if (data.age !== '' && data.age !== null && data.age !== undefined) {
      const ageNum = Number(data.age);
      if (!Number.isInteger(ageNum) || ageNum < 18 || ageNum > 100) {
        return 'Age must be a whole number between 18 and 100.';
      }
    }

    if (!data.role) return 'Role is required.';

    if (opts.requirePassword && !data.password) return 'Password is required.';
    if (data.password) {
      if (data.password.length < 6) return 'Password must be at least 6 characters long.';
      if (data.password !== data.confirmPassword) return 'Password and Confirm Password do not match.';
    }

    return null;
  };

  const handleOpenAdd = () => {
    setFormData(initialForm);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (staff) => {
    setSelectedStaff(staff);
    setFormData({
      fullName: staff.fullName,
      username: staff.username || '',
      email: staff.email,
      phone: staff.phone || '',
      age: staff.age !== null && staff.age !== undefined ? staff.age : '',
      role: staff.role === 'ADMINISTRATOR' ? 'ADMIN' : staff.role,
      password: '',
      confirmPassword: '',
    });
    setIsEditModalOpen(true);
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    const validationError = validateStaffForm(formData, { requirePassword: true });
    if (validationError) {
      onShowToast?.({ type: 'warning', title: 'Validation', message: validationError });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.createStaff({
        fullName: formData.fullName.trim(),
        username: formData.username.trim().toLowerCase(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        age: formData.age ? parseInt(formData.age, 10) : null,
        role: formData.role,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      if (res?.success) {
        onShowToast?.({
          type: 'success',
          title: 'Account Created',
          message: `Staff account for "${formData.fullName}" (${formData.role}) created successfully.`,
        });
        setIsAddModalOpen(false);
        fetchStaff();
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Creation Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStaff = async (e) => {
    e.preventDefault();
    // Password fields are optional on edit (blank = leave unchanged), so we
    // don't require them here, but if either is filled they still get
    // checked (length + match) by validateStaffForm.
    const validationError = validateStaffForm(formData, { requirePassword: false });
    if (validationError) {
      onShowToast?.({ type: 'warning', title: 'Validation', message: validationError });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        username: formData.username.trim().toLowerCase(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        age: formData.age ? parseInt(formData.age, 10) : null,
        role: formData.role,
      };
      if (formData.password) {
        payload.password = formData.password;
      }

      const res = await apiClient.updateStaff(selectedStaff.id, payload);
      if (res?.success) {
        onShowToast?.({
          type: 'success',
          title: 'Updated',
          message: `Staff account "${selectedStaff.fullName}" updated successfully.`,
        });
        setIsEditModalOpen(false);
        fetchStaff();
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Update Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  // Open Deactivation Confirmation Modal (AAM-05)
  const handleOpenDeactivateModal = (staff) => {
    if (user && (user.id === staff.id || user.username === staff.username || user.email === staff.email)) {
      onShowToast?.({
        type: 'warning',
        title: 'Action Prohibited',
        message: 'Administrators cannot deactivate their own active account.',
      });
      return;
    }
    setStaffToDeactivate(staff);
    setIsDeactivateModalOpen(true);
  };

  const handleConfirmDeactivation = async () => {
    if (!staffToDeactivate) return;
    setSubmitting(true);
    try {
      await apiClient.deactivateStaff(staffToDeactivate.id, { email: staffToDeactivate.email });
      onShowToast?.({
        type: 'warning',
        title: 'Account Deactivated',
        message: `Staff account "${staffToDeactivate.fullName}" has been deactivated. Login access is immediately revoked. Historical clinical and billing records are preserved.`,
      });
      setIsDeactivateModalOpen(false);
      setStaffToDeactivate(null);
      fetchStaff();
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Deactivation Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReactivateStaff = async (staff) => {
    try {
      await apiClient.activateStaff(staff.id, { email: staff.email });
      onShowToast?.({
        type: 'success',
        title: 'Account Reactivated',
        message: `Staff account "${staff.fullName}" has been reactivated.`,
      });
      fetchStaff();
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Reactivation Failed', message: err.message });
    }
  };

  const handleOpenDeleteModal = (staff) => {
    if (staff.id === 1 || staff.username === 'admin') {
      onShowToast?.({
        type: 'warning',
        title: 'Action Prohibited',
        message: 'The Primary System Administrator (ID:1) account cannot be deleted.',
      });
      return;
    }
    if (user && (user.id === staff.id || user.username === staff.username || user.email === staff.email)) {
      onShowToast?.({
        type: 'warning',
        title: 'Action Prohibited',
        message: 'Administrators cannot delete their own active account.',
      });
      return;
    }
    setStaffToDelete(staff);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!staffToDelete) return;
    setSubmitting(true);
    try {
      await apiClient.deleteStaff(staffToDelete.id, { email: staffToDelete.email });
      onShowToast?.({
        type: 'success',
        title: 'Account Deleted',
        message: `Staff account "${staffToDelete.fullName}" has been permanently deleted from the database.`,
      });
      setIsDeleteModalOpen(false);
      setStaffToDelete(null);
      await fetchStaff();
    } catch (err) {
      onShowToast?.({
        type: 'error',
        title: 'Deletion Failed',
        message: err.message || 'Failed to delete staff account.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStaff = staffList.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
        s.fullName?.toLowerCase().includes(q) ||
        s.username?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q) ||
        s.role?.toLowerCase().includes(q) ||
        (s.age && String(s.age).includes(q))
    );
  });

  // Calculate 5-member pagination details
  const totalPages = Math.ceil(filteredStaff.length / PAGE_SIZE) || 1;
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, filteredStaff.length);
  const paginatedStaff = filteredStaff.slice(startIndex, startIndex + PAGE_SIZE);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'ADMINISTRATOR':
      case 'ADMIN':
        return <span className="badge badge-danger">ADMIN</span>;
      case 'BRANCH_MANAGER':
        return <span className="badge badge-primary">BRANCH MANAGER</span>;
      case 'DOCTOR':
        return <span className="badge badge-success">DOCTOR</span>;
      case 'RECEPTIONIST':
        return <span className="badge badge-warning">RECEPTIONIST</span>;
      case 'NURSE':
        return <span className="badge badge-info">NURSE</span>;
      default:
        return <span className="badge badge-neutral">{role}</span>;
    }
  };

  return (
      <div className="fade-in">
        <div className="page-header">
          <div className="page-header-title">
            <h1>Staff Account Management</h1>
          </div>
          <div className="page-header-actions">
            <button className="btn btn-primary" onClick={handleOpenAdd}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Add Staff
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="filter-toolbar">
          <div className="filter-group" style={{ flex: 1, minWidth: '220px' }}>
            <input
                type="text"
                className="form-control"
                placeholder="Search Staff: Name, email, role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label>Role:</label>
            <select className="form-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">All Roles</option>
              <option value="ADMIN">ADMIN</option>
              <option value="BRANCH_MANAGER">BRANCH_MANAGER</option>
              <option value="RECEPTIONIST">RECEPTIONIST</option>
              <option value="DOCTOR">DOCTOR</option>
              <option value="NURSE">NURSE</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Status:</label>
            <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="true">Active</option>
              <option value="false">Deactivated</option>
            </select>
          </div>

          <button className="btn btn-secondary btn-sm" onClick={fetchStaff} title="Refresh Staff List">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10"></polyline>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
            Refresh
          </button>
        </div>

        {/* Staff Accounts Table */}
        <div className="card" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
              <tr>
                <th style={{ width: '60px' }}></th>
                <th>Name</th>
                <th>Age</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
              </thead>
              <tbody>
              {loading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      Loading staff directory...
                    </td>
                  </tr>
              ) : filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      No staff accounts match the search criteria.
                    </td>
                  </tr>
              ) : (
                  paginatedStaff.map((staff, index) => {
                    const isSelf = user && (user.id === staff.id || user.username === staff.username || user.email === staff.email);
                    const rowNumber = startIndex + index + 1;
                    return (
                        <tr key={staff.id}>
                          <td style={{ fontWeight: 600, color: '#64748b' }}>{rowNumber}</td>
                          <td>
                            <div style={{ fontWeight: 600, color: '#0f172a' }}>{staff.fullName}</div>
                          </td>
                          <td>
                            {staff.age ? (
                                <span style={{ fontWeight: 500, color: '#1e293b' }}>{staff.age} yrs</span>
                            ) : (
                                <span style={{ color: '#94a3b8' }}>—</span>
                            )}
                          </td>
                          <td>
                            <div style={{ fontSize: '0.85rem' }}>{staff.email}</div>
                            {staff.phone && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{staff.phone}</div>}
                          </td>
                          <td>{getRoleBadge(staff.role)}</td>
                          <td>
                            {staff.active ? (
                                <span className="badge badge-success">Active</span>
                            ) : (
                                <span className="badge badge-danger">Deactivated</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleOpenEdit(staff)}
                                  title="Edit Staff Information"
                              >
                                Edit
                              </button>

                              {staff.active ? (
                                  <button
                                      className="btn btn-danger btn-sm"
                                      onClick={() => handleOpenDeactivateModal(staff)}
                                      disabled={isSelf}
                                      title={isSelf ? 'Cannot deactivate your own active account' : 'Deactivate Staff Account'}
                                  >
                                    Deactivate
                                  </button>
                              ) : (
                                  <button
                                      className="btn btn-success btn-sm"
                                      onClick={() => handleReactivateStaff(staff)}
                                      title="Reactivate Staff Account"
                                  >
                                    Activate
                                  </button>
                              )}

                              <button
                                  className="btn btn-outline-danger btn-sm"
                                  onClick={() => handleOpenDeleteModal(staff)}
                                  disabled={isSelf || staff.id === 1 || staff.username === 'admin'}
                                  title={
                                    staff.id === 1 || staff.username === 'admin'
                                        ? 'Primary System Administrator cannot be deleted'
                                        : isSelf
                                            ? 'Cannot delete your own active account'
                                            : 'Permanently Delete Staff Account'
                                  }
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                    );
                  })
              )}
              </tbody>
            </table>
          </div>

          {/* 5-Member Pagination Bar */}
          {filteredStaff.length > 0 && (
              <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.875rem 1.25rem',
                    borderTop: '1px solid #e2e8f0',
                    backgroundColor: '#f8fafc',
                    fontSize: '0.85rem',
                    color: '#64748b',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
              >
                <div>
                  Showing <strong style={{ color: '#0f172a' }}>{startIndex + 1}</strong> to{' '}
                  <strong style={{ color: '#0f172a' }}>{endIndex}</strong> of{' '}
                  <strong style={{ color: '#0f172a' }}>{filteredStaff.length}</strong> staff accounts (5 per page)
                </div>

                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                  >
                    &larr; Previous
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                          key={pageNum}
                          className={`btn btn-sm ${currentPage === pageNum ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setCurrentPage(pageNum)}
                          style={{
                            minWidth: '32px',
                            padding: '4px 8px',
                            fontSize: '0.8rem',
                            fontWeight: currentPage === pageNum ? 700 : 500,
                          }}
                      >
                        {pageNum}
                      </button>
                  ))}

                  <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                  >
                    Next &rarr;
                  </button>
                </div>
              </div>
          )}
        </div>

        {/* Add Staff Modal  */}
        <Modal
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
            title="Add Staff"
            footer={
              <>
                <button className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)} disabled={submitting}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleCreateStaff} disabled={submitting}>
                  {submitting ? 'Creating ...' : 'Add Staff Account'}
                </button>
              </>
            }
        >
          <form onSubmit={handleCreateStaff}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Kasun Perera"
                  value={formData.fullName}
                  onChange={(e) => { if (/^[A-Za-z\s'-]*$/.test(e.target.value)) setFormData({ ...formData, fullName: e.target.value }); }}
                  required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Username *</label>
              <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. kperera"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                    type="email"
                    className="form-control"
                    placeholder="doctor@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                    type="text"
                    className="form-control"
                    placeholder="0771234567"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/[^0-9]/g, '').slice(0, 10) })}
                    maxLength={10}
                    inputMode="numeric"
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                    className="form-select"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="BRANCH_MANAGER">BRANCH_MANAGER</option>
                  <option value="RECEPTIONIST">RECEPTIONIST</option>
                  <option value="DOCTOR">DOCTOR</option>
                  <option value="NURSE">NURSE</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Age (Years)</label>
                <input
                    type="number"
                    className="form-control"
                    placeholder="e.g. 32"
                    min="18"
                    max="100"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Password * (min 6 chars)</label>
                <input
                    type="password"
                    className="form-control"
                    placeholder="Enter password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password *</label>
                <input
                    type="password"
                    className="form-control"
                    placeholder="Confirm password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    required
                />
              </div>
            </div>
          </form>
        </Modal>

        {/* Edit Staff Modal  */}
        <Modal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            title="Edit Staff Account"
            footer={
              <>
                <button className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)} disabled={submitting}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleUpdateStaff} disabled={submitting}>
                  {submitting ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </>
            }
        >
          <form onSubmit={handleUpdateStaff}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                  type="text"
                  className="form-control"
                  value={formData.fullName}
                  onChange={(e) => { if (/^[A-Za-z\s'-]*$/.test(e.target.value)) setFormData({ ...formData, fullName: e.target.value }); }}
                  required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Username *</label>
              <input
                  type="text"
                  className="form-control"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
              />
              <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                Changing this changes what this staff member types in at login.
              </p>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                    type="email"
                    className="form-control"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                    type="text"
                    className="form-control"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/[^0-9]/g, '').slice(0, 10) })}
                    maxLength={10}
                    inputMode="numeric"
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                    className="form-select"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="BRANCH_MANAGER">BRANCH_MANAGER</option>
                  <option value="RECEPTIONIST">RECEPTIONIST</option>
                  <option value="DOCTOR">DOCTOR</option>
                  <option value="NURSE">NURSE</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Age (Years)</label>
                <input
                    type="number"
                    className="form-control"
                    placeholder="e.g. 32"
                    min="18"
                    max="100"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">New Password (optional, min 6 chars)</label>
                <input
                    type="password"
                    className="form-control"
                    placeholder="Leave blank to keep current password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input
                    type="password"
                    className="form-control"
                    placeholder="Confirm new password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                />
              </div>
            </div>
          </form>
        </Modal>

        {/* Deactivate Confirmation Modal */}
        <Modal
            isOpen={isDeactivateModalOpen}
            onClose={() => setIsDeactivateModalOpen(false)}
            title="Confirm Account Deactivation"
            footer={
              <>
                <button
                    className="btn btn-secondary"
                    onClick={() => setIsDeactivateModalOpen(false)}
                    disabled={submitting}
                >
                  Cancel
                </button>
                <button
                    className="btn btn-danger"
                    onClick={handleConfirmDeactivation}
                    disabled={submitting}
                >
                  {submitting ? 'Deactivating...' : 'Confirm Deactivation'}
                </button>
              </>
            }
        >
          <div style={{ padding: '0.5rem 0' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <div style={{ fontSize: '2rem' }}>⚠️</div>
              <div>
                <p style={{ fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem' }}>
                  Are you sure you want to deactivate this staff account?
                </p>
                <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '0.75rem', lineHeight: 1.5 }}>
                  Staff Member: <strong>{staffToDeactivate?.fullName}</strong> ({staffToDeactivate?.email})
                </p>
                <div
                    style={{
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      padding: '0.75rem',
                      fontSize: '0.8rem',
                      color: '#475569',
                      lineHeight: 1.4,
                    }}
                >
                  &bull; Login access for this user will be revoked immediately.<br />
                  &bull; <strong>Historical records are preserved:</strong> All consultations, treatments, invoices, payments, and audit logs linked to this staff member will remain completely intact.
                </div>
              </div>
            </div>
          </div>
        </Modal>

        {/* Permanent Delete Confirmation Modal */}
        <Modal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            title="Confirm Permanent Account Deletion"
            footer={
              <>
                <button
                    className="btn btn-secondary"
                    onClick={() => setIsDeleteModalOpen(false)}
                    disabled={submitting}
                >
                  Cancel
                </button>
                <button
                    className="btn btn-danger"
                    onClick={handleConfirmDelete}
                    disabled={submitting}
                >
                  {submitting ? 'Deleting...' : 'Permanently Delete'}
                </button>
              </>
            }
        >
          <div style={{ padding: '0.5rem 0' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <div style={{ fontSize: '2rem' }}>🗑️</div>
              <div>
                <p style={{ fontWeight: 600, color: '#dc2626', marginBottom: '0.5rem' }}>
                  Are you sure you want to permanently delete this staff member?
                </p>
                <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '0.75rem', lineHeight: 1.5 }}>
                  Staff Member: <strong>{staffToDelete?.fullName}</strong> ({staffToDelete?.email})
                  <br />
                  Role: <strong>{staffToDelete?.role}</strong> | ID: <strong>#{staffToDelete?.id}</strong>
                </p>
                <div
                    style={{
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '6px',
                      padding: '0.75rem',
                      fontSize: '0.8rem',
                      color: '#991b1b',
                      lineHeight: 1.4,
                    }}
                >
                  &bull; <strong>Permanent Removal:</strong> This record will be completely removed from the database and Supabase.<br />
                  &bull; This action cannot be undone.
                </div>
              </div>
            </div>
          </div>
        </Modal>
      </div>
  );
}