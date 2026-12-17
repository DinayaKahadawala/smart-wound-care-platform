import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { apiClient } from '../../common/api/apiClient';
import { useAuth } from '../../common/context/AuthContext';
import Modal from '../../common/components/Modal';
import { generateInvoicePdf } from '../../common/utils/invoicePdfGenerator';

// The /billing/patients lookup returns the raw Patient entity
// (patientId/firstName/lastName/dateOfBirth), not the fullName/id/age
// shape the doctor lookup returns (that one really is a StaffResponseDto
// with those fields). These bridge the mismatch so the invoice form shows
// real patient names/ages instead of blanks.
const getPatientFullName = (p) => [p?.firstName, p?.lastName].filter(Boolean).join(' ') || 'Unknown Patient';
const getPatientAge = (p) => {
  if (!p?.dateOfBirth) return '';
  const dob = new Date(p.dateOfBirth);
  if (Number.isNaN(dob.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const hadBirthdayThisYear = (today.getMonth() > dob.getMonth()) ||
      (today.getMonth() === dob.getMonth() && today.getDate() >= dob.getDate());
  if (!hadBirthdayThisYear) age -= 1;
  return String(age);
};

export default function BillingManagementPage({ initialTab = 'invoices', onShowToast, onUpdateApprovalCount }) {
  const { hasRole, user } = useAuth();
  const isManager = hasRole(['BRANCH_MANAGER', 'ADMIN', 'ADMINISTRATOR']);
  const isReceptionist = hasRole(['RECEPTIONIST', 'ADMIN', 'ADMINISTRATOR']);

  // Tabs: 'invoices', 'approvals', 'refunds', 'audit'
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Invoices state
  const [invoices, setInvoices] = useState([]);
  const [loadingInvoices, setLoadingInvoices] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Approvals state
  const [approvals, setApprovals] = useState([]);
  const [loadingApprovals, setLoadingApprovals] = useState(false);
  const [approvalStatusFilter, setApprovalStatusFilter] = useState('ALL');
  const [approvalSearchQuery, setApprovalSearchQuery] = useState('');

  // Refunds state
  const [refunds, setRefunds] = useState([]);
  const [loadingRefunds, setLoadingRefunds] = useState(false);

  // Audit Logs state
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [selectedInvoiceAudit, setSelectedInvoiceAudit] = useState(null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isEditPaymentModalOpen, setIsEditPaymentModalOpen] = useState(false);
  const [isRequestApprovalModalOpen, setIsRequestApprovalModalOpen] = useState(false);
  const [isDecideApprovalModalOpen, setIsDecideApprovalModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [selectedPaymentToEdit, setSelectedPaymentToEdit] = useState(null);
  const [receiptPayments, setReceiptPayments] = useState([]);
  const [receiptRefunds, setReceiptRefunds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Dynamic Lookup data
  const [availablePatients, setAvailablePatients] = useState([]);
  const [availableDoctors, setAvailableDoctors] = useState([]);
  const [patientTreatments, setPatientTreatments] = useState([]);
  const [patientFollowUps, setPatientFollowUps] = useState([]);

  // Form: Create Invoice
  const initialInvoiceForm = {
    patientId: null,
    patientName: '',
    patientContact: '',
    age: '',
    doctorId: null,
    doctorName: '',
    visitId: null,
    appointmentId: null,
    followUpId: null,
    serviceReference: '',
    treatmentType: 'Diabetic Wound Care & Debridement',
    issueDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    discount: 0,
    taxRate: 0,
    notes: 'Wound care consultation & clinical dressing',
    // UNPAID | PARTIAL | FULL — chosen in the "Payment at billing" section.
    // Defaults to UNPAID so a new invoice starts as ISSUED and payments are
    // recorded afterwards through the Record Payment flow.
    paymentMode: 'UNPAID',
    initialPaymentAmount: '',
    paymentMethod: 'CASH',
    transactionReference: '',
    paymentNotes: '',
    items: [
      { description: 'Clinical Consultation & Assessment', quantity: 1, unitPrice: 3500 },
      { description: 'Surgical Debridement Procedure', quantity: 1, unitPrice: 8000 },
      { description: 'Antimicrobial Silver Alginate Dressing Pad', quantity: 2, unitPrice: 1500 },
    ],
  };
  const [createInvoiceForm, setCreateInvoiceForm] = useState(initialInvoiceForm);

  // Form: Record Payment
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    paymentMethod: 'CREDIT_CARD',
    transactionReference: '',
    notes: 'Payment recorded via reception',
  });

  // Form: Edit Payment
  const [editPaymentForm, setEditPaymentForm] = useState({
    paymentId: null,
    amount: '',
    paymentMethod: 'CREDIT_CARD',
    transactionReference: '',
    notes: '',
  });

  // Form: Request Approval (Receptionist)
  const [approvalRequestForm, setApprovalRequestForm] = useState({
    requestType: 'REFUND',
    refundAmount: '',
    paymentId: null,
    reason: '',
    proposedChangesJson: '',
  });

  // Form: Decide Approval (Manager)
  const [decisionForm, setDecisionForm] = useState({
    status: 'APPROVED',
    managerComments: '',
  });

  // Fetch Lookups (Patients & Doctors) for invoice generation
  const fetchBillingLookups = useCallback(async () => {
    try {
      const [patRes, docRes] = await Promise.all([
        apiClient.getBillingPatients(),
        apiClient.getBillingDoctors(),
      ]);
      if (patRes?.success && patRes.data) {
        setAvailablePatients(patRes.data);
        if (patRes.data.length > 0 && !createInvoiceForm.patientName) {
          const firstPat = patRes.data[0];
          setCreateInvoiceForm(prev => ({
            ...prev,
            patientId: firstPat.patientId,
            patientName: getPatientFullName(firstPat),
            patientContact: firstPat.contactNumber || '',
            age: getPatientAge(firstPat),
          }));
          // Also fetch treatments for first patient
          try {
            const trtRes = await apiClient.getBillingTreatments(firstPat.patientId);
            if (trtRes?.success && trtRes.data) {
              setPatientTreatments(trtRes.data);
            }
          } catch (_) { }
        }
      }
      if (docRes?.success && docRes.data) {
        setAvailableDoctors(docRes.data);
        if (docRes.data.length > 0 && !createInvoiceForm.doctorName) {
          const firstDoc = docRes.data[0];
          setCreateInvoiceForm(prev => ({
            ...prev,
            doctorId: firstDoc.id,
            doctorName: firstDoc.fullName,
          }));
        }
      }
    } catch (e) {
      // Lookups fallback
    }
  }, []);

  useEffect(() => {
    fetchBillingLookups();
  }, [fetchBillingLookups]);

  // Load Invoices
  const fetchInvoices = useCallback(async () => {
    setLoadingInvoices(true);
    try {
      const res = await apiClient.getInvoices({ status: statusFilter === 'ALL' ? undefined : statusFilter });
      if (res?.success) {
        setInvoices(res.data || []);
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Error', message: 'Failed to load invoices.' });
    } finally {
      setLoadingInvoices(false);
    }
  }, [statusFilter, onShowToast]);

  // Load Approvals
  const fetchApprovals = useCallback(async () => {
    if (!isManager) return;
    setLoadingApprovals(true);
    try {
      const res = await apiClient.getApprovalRequests({
        status: approvalStatusFilter === 'ALL' ? undefined : approvalStatusFilter,
        search: approvalSearchQuery || undefined,
      });
      if (res?.success) {
        const list = res.data || [];
        setApprovals(list);
        const pendingCount = list.filter((a) => a.status === 'PENDING').length;
        onUpdateApprovalCount?.(pendingCount);
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Error', message: 'Failed to load approvals.' });
    } finally {
      setLoadingApprovals(false);
    }
  }, [approvalStatusFilter, approvalSearchQuery, isManager, onShowToast, onUpdateApprovalCount]);

  // Load Refunds
  const fetchRefunds = useCallback(async () => {
    setLoadingRefunds(true);
    try {
      const res = await apiClient.getAllRefunds();
      if (res?.success) {
        setRefunds(res.data || []);
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Error', message: 'Failed to load refunds.' });
    } finally {
      setLoadingRefunds(false);
    }
  }, [onShowToast]);

  // Load System Audit Logs
  const fetchAuditLogs = useCallback(async () => {
    if (!isManager) return;
    setLoadingAudit(true);
    try {
      const res = await apiClient.getAllAuditLogs();
      if (res?.success) {
        setAuditLogs(res.data || []);
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Error', message: 'Failed to load audit logs.' });
    } finally {
      setLoadingAudit(false);
    }
  }, [isManager, onShowToast]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  useEffect(() => {
    if (activeTab === 'approvals') {
      fetchApprovals();
    } else if (activeTab === 'refunds') {
      fetchRefunds();
    } else if (activeTab === 'audit') {
      fetchAuditLogs();
    }
  }, [activeTab, fetchApprovals, fetchRefunds, fetchAuditLogs]);

  // Lookup selection handlers
  const handleSelectPatient = async (patientId) => {
    if (!patientId) {
      setCreateInvoiceForm(prev => ({
        ...prev,
        patientId: null,
        patientName: '',
        patientContact: '',
        age: '',
        visitId: null,
        serviceReference: '',
      }));
      setPatientTreatments([]);
      return;
    }
    const pat = availablePatients.find(p => String(p.patientId) === String(patientId));
    if (pat) {
      setCreateInvoiceForm(prev => ({
        ...prev,
        patientId: pat.patientId,
        patientName: getPatientFullName(pat),
        patientContact: pat.contactNumber || '',
        age: getPatientAge(pat),
        visitId: null,
        serviceReference: '',
      }));

      // Fetch patient's clinical treatments and follow-ups for visit linkage
      try {
        const [trtRes, fuRes] = await Promise.all([
          apiClient.getBillingTreatments(pat.patientId).catch(() => ({ success: false })),
          apiClient.getBillingFollowUps(pat.patientId).catch(() => ({ success: false })),
        ]);
        if (trtRes?.success && trtRes.data) {
          setPatientTreatments(trtRes.data);
        } else {
          setPatientTreatments([]);
        }
        if (fuRes?.success && fuRes.data) {
          setPatientFollowUps(fuRes.data);
        } else {
          setPatientFollowUps([]);
        }
      } catch (_) {
        setPatientTreatments([]);
        setPatientFollowUps([]);
      }
    }
  };

  const handleSelectTreatment = (treatmentId) => {
    if (!treatmentId) {
      setCreateInvoiceForm(prev => ({
        ...prev,
        visitId: null,
        serviceReference: prev.followUpId ? `FU-${prev.followUpId}` : '',
      }));
      return;
    }
    const trt = patientTreatments.find(t => String(t.id) === String(treatmentId));
    if (trt) {
      setCreateInvoiceForm(prev => ({
        ...prev,
        visitId: trt.id,
        serviceReference: prev.followUpId ? `TRT-${trt.id} / FU-${prev.followUpId}` : `TRT-${trt.id}`,
        treatmentType: trt.treatmentType || prev.treatmentType,
      }));
    }
  };

  const handleSelectFollowUp = (followUpId) => {
    if (!followUpId) {
      setCreateInvoiceForm(prev => ({
        ...prev,
        followUpId: null,
        serviceReference: prev.visitId ? `TRT-${prev.visitId}` : '',
      }));
      return;
    }
    const fu = patientFollowUps.find(f => String(f.id) === String(followUpId));
    if (fu) {
      setCreateInvoiceForm(prev => ({
        ...prev,
        followUpId: fu.id,
        serviceReference: prev.visitId ? `TRT-${prev.visitId} / FU-${fu.id}` : `FU-${fu.id}`,
        treatmentType: fu.woundType ? `${fu.woundType} Care & Dressing` : prev.treatmentType,
      }));
    }
  };

  const handleLinkTreatmentItem = (trt) => {
    if (!trt) return;
    setCreateInvoiceForm(prev => ({
      ...prev,
      visitId: trt.id,
      serviceReference: `TRT-${trt.id}`,
      treatmentType: trt.treatmentType || prev.treatmentType,
      items: [
        ...prev.items,
        {
          description: `${trt.treatmentType} (${trt.woundType || 'Wound Care'})`,
          quantity: 1,
          unitPrice: trt.cost != null ? Number(trt.cost) : 4500,
        },
      ],
    }));
    onShowToast?.({
      type: 'info',
      title: 'Procedure Added',
      message: `Added ${trt.treatmentType} procedure line item (Rs. ${trt.cost || 4500}).`,
    });
  };

  const handleOpenCreateModal = () => {
    if (availablePatients.length > 0) {
      const firstPat = availablePatients[0];
      setCreateInvoiceForm({
        ...initialInvoiceForm,
        patientId: firstPat.patientId,
        patientName: getPatientFullName(firstPat),
        patientContact: firstPat.contactNumber || '',
        age: getPatientAge(firstPat),
        doctorId: availableDoctors.length > 0 ? availableDoctors[0].id : null,
        doctorName: availableDoctors.length > 0 ? availableDoctors[0].fullName : '',
        transactionReference: `TXN-${Math.floor(10000 + Math.random() * 90000)}`,
      });
      // Fetch treatments
      apiClient.getBillingTreatments(firstPat.patientId).then(res => {
        if (res?.success && res.data) setPatientTreatments(res.data);
      }).catch(() => setPatientTreatments([]));
    } else {
      setCreateInvoiceForm({
        ...initialInvoiceForm,
        transactionReference: `TXN-${Math.floor(10000 + Math.random() * 90000)}`,
      });
      setPatientTreatments([]);
    }
    setIsCreateModalOpen(true);
  };

  const handleSelectDoctor = (doctorId) => {
    const doc = availableDoctors.find(d => String(d.id) === String(doctorId));
    if (doc) {
      setCreateInvoiceForm(prev => ({
        ...prev,
        doctorId: doc.id,
        doctorName: doc.fullName,
      }));
    }
  };

  const handleAddPresetItem = (description, unitPrice) => {
    setCreateInvoiceForm(prev => ({
      ...prev,
      items: [...prev.items, { description, quantity: 1, unitPrice }],
    }));
  };

  const handleOpenReceipt = async (inv) => {
    setSelectedReceipt(inv);
    setIsReceiptModalOpen(true);
    try {
      const [pRes, rRes] = await Promise.all([
        apiClient.getInvoicePayments(inv.id),
        apiClient.getInvoiceRefunds(inv.id),
      ]);
      setReceiptPayments(pRes?.success ? pRes.data || [] : []);
      setReceiptRefunds(rRes?.success ? rRes.data || [] : []);
    } catch (e) {
      setReceiptPayments([]);
      setReceiptRefunds([]);
    }
  };

  // Invoice calculations helper
  const calculateTotals = () => {
    const subtotal = createInvoiceForm.items.reduce(
        (acc, item) => acc + (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0),
        0
    );
    const discount = parseFloat(createInvoiceForm.discount) || 0;
    const taxableAmount = Math.max(0, subtotal - discount);
    const taxRate = parseFloat(createInvoiceForm.taxRate) || 0;
    const tax = taxableAmount * (taxRate / 100);
    const total = taxableAmount + tax;
    return { subtotal, discount, tax, total };
  };

  // Add Item to Invoice
  const handleAddItem = () => {
    setCreateInvoiceForm({
      ...createInvoiceForm,
      items: [...createInvoiceForm.items, { description: '', quantity: 1, unitPrice: 0 }],
    });
  };

  const handleRemoveItem = (index) => {
    // Previously blocked removing the last remaining row, so a user who
    // wanted to clear the form and start over couldn't get rid of it.
    // handleCreateInvoice() already refuses to submit with zero items
    // (see its "at least one item" validation below), so it's safe to let
    // the list go down to empty here — the "+ Add Item" button is right
    // there to add a fresh row back.
    const newItems = createInvoiceForm.items.filter((_, i) => i !== index);
    setCreateInvoiceForm({ ...createInvoiceForm, items: newItems });
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...createInvoiceForm.items];
    newItems[index][field] = value;
    setCreateInvoiceForm({ ...createInvoiceForm, items: newItems });
  };

  // Download Invoice PDF
  const handleDownloadPdf = async (inv, payments = null) => {
    try {
      let pmts = payments;
      if (!pmts && inv?.id) {
        const res = await apiClient.getInvoicePayments(inv.id);
        pmts = res?.success ? res.data : [];
      }
      generateInvoicePdf(inv, pmts || [], user?.fullName || user?.username || 'Authorized Staff');
      onShowToast?.({
        type: 'success',
        title: 'PDF Downloaded',
        message: `Invoice #${inv.invoiceNumber} has been downloaded as a PDF document.`,
      });
    } catch (err) {
      generateInvoicePdf(inv, [], user?.fullName || user?.username || 'Authorized Staff');
      onShowToast?.({
        type: 'success',
        title: 'PDF Downloaded',
        message: `Invoice #${inv.invoiceNumber} has been downloaded as a PDF document.`,
      });
    }
  };

  const handleCreateInvoice = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!createInvoiceForm.patientName || createInvoiceForm.items.length === 0) {
      onShowToast?.({ type: 'warning', title: 'Validation', message: 'Please add patient details and at least one item.' });
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (createInvoiceForm.issueDate && createInvoiceForm.issueDate < todayStr) {
      onShowToast?.({
        type: 'warning',
        title: 'Invalid Issue Date',
        message: 'Issue date cannot be in the past.',
      });
      return;
    }

    if (createInvoiceForm.dueDate && createInvoiceForm.issueDate && createInvoiceForm.dueDate < createInvoiceForm.issueDate) {
      onShowToast?.({
        type: 'warning',
        title: 'Invalid Due Date',
        message: 'Due date cannot be earlier than the issue date.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const mode = createInvoiceForm.paymentMode || 'UNPAID';
      let initialPayAmt = 0;
      if (mode === 'FULL') {
        initialPayAmt = totals.total;
      } else if (mode === 'PARTIAL') {
        initialPayAmt = parseFloat(createInvoiceForm.initialPaymentAmount);
        if (isNaN(initialPayAmt) || initialPayAmt <= 0 || initialPayAmt >= totals.total) {
          onShowToast?.({
            type: 'warning',
            title: 'Invalid Partial Payment',
            message: 'Enter an amount greater than 0 and less than the grand total (Rs. ' + totals.total.toFixed(2) + ').',
          });
          setSubmitting(false);
          return;
        }
      }

      const { paymentMode, ...formRest } = createInvoiceForm;
      const payload = {
        ...formRest,
        recordInitialPayment: initialPayAmt > 0,
        initialPaymentAmount: initialPayAmt,
        paymentMethod: createInvoiceForm.paymentMethod || 'CASH',
        transactionReference: initialPayAmt > 0
            ? (createInvoiceForm.transactionReference || `TXN-${Date.now().toString().slice(-6)}`)
            : '',
        paymentNotes: initialPayAmt > 0 ? (createInvoiceForm.paymentNotes || 'Paid at reception') : '',
        // No automatic approval request: it would lock the invoice
        // (PENDING_APPROVAL) and block Record Payment.
        submitApprovalRequest: false,
        approvalReason: '',
      };

      const res = await apiClient.createInvoice(payload);
      if (res?.success) {
        onShowToast?.({
          type: 'success',
          title: 'Invoice & Database Records Created',
          message: `Invoice #${res.data.invoiceNumber} generated! Invoices, Payments, and Approval Requests tables updated.`,
        });
        setIsCreateModalOpen(false);
        fetchInvoices();
        fetchApprovals();
        generateInvoicePdf(res.data, res.data.payment ? [res.data.payment] : [], user?.fullName || user?.username || 'Authorized Staff');
        handleOpenReceipt(res.data);
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Invoice Creation Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  // Open Payment Modal
  const handleOpenPayment = (inv) => {
    setSelectedInvoice(inv);
    setPaymentForm({
      amount: inv.balanceDue,
      paymentMethod: 'CREDIT_CARD',
      transactionReference: `TXN-${Math.floor(10000 + Math.random() * 90000)}`,
      notes: 'Payment recorded via portal',
    });
    setIsPaymentModalOpen(true);
  };

  // Record Payment Submission
  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const payAmount = parseFloat(paymentForm.amount);
    if (isNaN(payAmount) || payAmount <= 0) {
      onShowToast?.({ type: 'warning', title: 'Validation', message: 'Payment amount must be greater than 0.' });
      return;
    }
    if (payAmount > selectedInvoice.balanceDue) {
      onShowToast?.({
        type: 'warning',
        title: 'Overpayment Prevented',
        message: `Payment (Rs. ${payAmount}) exceeds outstanding balance (Rs. ${selectedInvoice.balanceDue}).`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.recordPayment(selectedInvoice.id, {
        amount: payAmount,
        paymentMethod: paymentForm.paymentMethod,
        transactionReference: paymentForm.transactionReference,
        notes: paymentForm.notes,
      });
      if (res?.success) {
        onShowToast?.({
          type: 'success',
          title: 'Payment Recorded',
          message: `Payment of Rs. ${payAmount} recorded for Invoice #${selectedInvoice.invoiceNumber}.`,
        });
        setIsPaymentModalOpen(false);
        fetchInvoices();
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Payment Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  // Open Edit Payment Modal
  const handleOpenEditPayment = (payment, invoice) => {
    setSelectedPaymentToEdit(payment);
    setSelectedInvoice(invoice || selectedReceipt);
    setEditPaymentForm({
      paymentId: payment.id,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod || 'CREDIT_CARD',
      transactionReference: payment.transactionReference || '',
      notes: payment.notes || '',
    });
    setIsEditPaymentModalOpen(true);
  };

  // Submit Edit Payment
  const handleEditPaymentSubmit = async (e) => {
    e.preventDefault();
    const newAmount = parseFloat(editPaymentForm.amount);
    if (isNaN(newAmount) || newAmount <= 0) {
      onShowToast?.({ type: 'warning', title: 'Validation', message: 'Payment amount must be greater than 0.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.editPayment(editPaymentForm.paymentId, {
        amount: newAmount,
        paymentMethod: editPaymentForm.paymentMethod,
        transactionReference: editPaymentForm.transactionReference,
        notes: editPaymentForm.notes,
      });
      if (res?.success) {
        onShowToast?.({
          type: 'success',
          title: 'Payment Updated',
          message: `Payment #${editPaymentForm.paymentId} updated successfully to Rs. ${newAmount}.`,
        });
        setIsEditPaymentModalOpen(false);
        fetchInvoices();
        if (selectedReceipt?.id) {
          const [pRes, rRes] = await Promise.all([
            apiClient.getInvoicePayments(selectedReceipt.id),
            apiClient.getInvoiceRefunds(selectedReceipt.id),
          ]);
          setReceiptPayments(pRes?.success ? pRes.data || [] : []);
          setReceiptRefunds(rRes?.success ? rRes.data || [] : []);
          const updatedInv = await apiClient.getInvoiceById(selectedReceipt.id);
          if (updatedInv?.success) setSelectedReceipt(updatedInv.data);
        }
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Payment Update Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  // Open Request Approval Modal
  const handleOpenApprovalRequest = (inv) => {
    setSelectedInvoice(inv);
    const eligibleRefund = Math.max(0, (inv.amountPaid || 0) - (inv.totalRefunded || 0));
    const defaultType = inv.status === 'PAID' || inv.status === 'PARTIALLY_PAID' ? 'REFUND' : 'CANCELLATION';
    setApprovalRequestForm({
      requestType: defaultType,
      refundAmount: eligibleRefund > 0 ? String(eligibleRefund) : '',
      paymentId: null,
      reason: '',
      proposedChangesJson: '',
    });
    setIsRequestApprovalModalOpen(true);
  };

  // Submit Approval Request
  const handleSubmitApprovalRequest = async (e) => {
    e.preventDefault();
    if (!approvalRequestForm.reason.trim()) {
      onShowToast?.({ type: 'warning', title: 'Validation', message: 'Please enter a justification reason.' });
      return;
    }

    let changesJson = approvalRequestForm.proposedChangesJson;
    if (approvalRequestForm.requestType === 'REFUND') {
      const refAmt = parseFloat(approvalRequestForm.refundAmount);
      const eligible = Math.max(0, (selectedInvoice?.amountPaid || 0) - (selectedInvoice?.totalRefunded || 0));
      if (isNaN(refAmt) || refAmt <= 0) {
        onShowToast?.({ type: 'warning', title: 'Validation', message: 'Please enter a valid refund amount.' });
        return;
      }
      if (refAmt > eligible) {
        onShowToast?.({
          type: 'warning',
          title: 'Validation',
          message: `Refund amount (Rs. ${refAmt}) exceeds eligible paid amount (Rs. ${eligible}).`,
        });
        return;
      }
      changesJson = JSON.stringify({
        refundAmount: refAmt,
        paymentId: approvalRequestForm.paymentId || null,
      });
    }

    setSubmitting(true);
    try {
      const res = await apiClient.submitApprovalRequest({
        invoiceId: selectedInvoice.id,
        requestType: approvalRequestForm.requestType,
        reason: approvalRequestForm.reason,
        proposedChangesJson: changesJson,
      });
      if (res?.success) {
        onShowToast?.({
          type: 'success',
          title: 'Approval Requested',
          message: `${approvalRequestForm.requestType} request submitted for Manager review.`,
        });
        setIsRequestApprovalModalOpen(false);
        fetchInvoices();
        fetchApprovals();
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Request Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  // Open Decide Approval Modal
  const handleOpenDecideApproval = (appr) => {
    setSelectedApproval(appr);
    setDecisionForm({
      status: 'APPROVED',
      managerComments: 'Approved after verification.',
    });
    setIsDecideApprovalModalOpen(true);
  };

  // Submit Manager Decision
  const handleDecideApproval = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiClient.decideApproval(selectedApproval.id, {
        status: decisionForm.status,
        managerComments: decisionForm.managerComments,
      });
      if (res?.success) {
        onShowToast?.({
          type: 'success',
          title: 'Decision Recorded',
          message: `Request #${selectedApproval.id} marked as ${decisionForm.status}.`,
        });
        setIsDecideApprovalModalOpen(false);
        fetchApprovals();
        fetchInvoices();
        fetchRefunds();
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Decision Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  // Open Invoice Audit Trail Modal
  const handleOpenAuditModal = async (inv) => {
    setSelectedInvoice(inv);
    setIsAuditModalOpen(true);
    try {
      const res = await apiClient.getInvoiceAuditTrail(inv.id);
      if (res?.success) {
        setSelectedInvoiceAudit(res.data || []);
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Error', message: 'Failed to load invoice audit trail.' });
    }
  };

  // Sorting state for tables
  const [invoiceSortField, setInvoiceSortField] = useState('id');
  const [invoiceSortOrder, setInvoiceSortOrder] = useState('desc');
  const [approvalSortField, setApprovalSortField] = useState('id');
  const [approvalSortOrder, setApprovalSortOrder] = useState('desc');
  const [refundSortField, setRefundSortField] = useState('invoiceId');
  const [refundSortOrder, setRefundSortOrder] = useState('asc');

  const handleSortInvoices = (field) => {
    if (invoiceSortField === field) {
      setInvoiceSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setInvoiceSortField(field);
      setInvoiceSortOrder('asc');
    }
  };

  const handleSortApprovals = (field) => {
    if (approvalSortField === field) {
      setApprovalSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setApprovalSortField(field);
      setApprovalSortOrder('asc');
    }
  };

  const handleSortRefunds = (field) => {
    if (refundSortField === field) {
      setRefundSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setRefundSortField(field);
      setRefundSortOrder('asc');
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const q = searchQuery.toLowerCase();
    return (
        inv.invoiceNumber?.toLowerCase().includes(q) ||
        inv.patientName?.toLowerCase().includes(q) ||
        inv.doctorName?.toLowerCase().includes(q) ||
        inv.treatmentType?.toLowerCase().includes(q)
    );
  });

  const sortedInvoices = useMemo(() => {
    return [...filteredInvoices].sort((a, b) => {
      let res = 0;
      if (invoiceSortField === 'id') {
        res = Number(a.id) - Number(b.id);
      } else if (invoiceSortField === 'totalAmount') {
        res = (Number(a.totalAmount) || 0) - (Number(b.totalAmount) || 0);
      } else if (invoiceSortField === 'amountPaid') {
        res = (Number(a.amountPaid) || 0) - (Number(b.amountPaid) || 0);
      } else if (invoiceSortField === 'balanceDue') {
        res = (Number(a.balanceDue) || 0) - (Number(b.balanceDue) || 0);
      } else if (invoiceSortField === 'issueDate') {
        res = new Date(a.issueDate || 0) - new Date(b.issueDate || 0);
      } else {
        const aVal = String(a[invoiceSortField] || '').toLowerCase();
        const bVal = String(b[invoiceSortField] || '').toLowerCase();
        res = aVal.localeCompare(bVal);
      }
      return invoiceSortOrder === 'asc' ? res : -res;
    });
  }, [filteredInvoices, invoiceSortField, invoiceSortOrder]);

  const sortedApprovals = useMemo(() => {
    return [...approvals].sort((a, b) => {
      let res = 0;
      if (approvalSortField === 'id') {
        res = Number(a.id) - Number(b.id);
      } else if (approvalSortField === 'amount') {
        res = (Number(a.amount) || 0) - (Number(b.amount) || 0);
      } else if (approvalSortField === 'requestedAt') {
        res = new Date(a.requestedAt || 0).getTime() - new Date(b.requestedAt || 0).getTime();
      } else {
        const aVal = String(a[approvalSortField] || '').toLowerCase();
        const bVal = String(b[approvalSortField] || '').toLowerCase();
        res = aVal.localeCompare(bVal);
      }
      return approvalSortOrder === 'asc' ? res : -res;
    });
  }, [approvals, approvalSortField, approvalSortOrder]);

  const sortedRefunds = useMemo(() => {
    return [...refunds].sort((a, b) => {
      let res = 0;
      if (refundSortField === 'id' || refundSortField === 'invoiceId' || refundSortField === 'paymentId') {
        res = (Number(a[refundSortField]) || 0) - (Number(b[refundSortField]) || 0);
      } else if (refundSortField === 'amount') {
        res = (Number(a.amount) || 0) - (Number(b.amount) || 0);
      } else if (refundSortField === 'refundDate') {
        res = new Date(a.refundDate || 0).getTime() - new Date(b.refundDate || 0).getTime();
      } else {
        const aVal = String(a[refundSortField] || '').toLowerCase();
        const bVal = String(b[refundSortField] || '').toLowerCase();
        res = aVal.localeCompare(bVal, undefined, { numeric: true });
      }
      return refundSortOrder === 'asc' ? res : -res;
    });
  }, [refunds, refundSortField, refundSortOrder]);

  const getInvoiceStatusBadge = (status) => {
    switch (status) {
      case 'PAID':
        return <span className="badge badge-success">Paid</span>;
      case 'PARTIALLY_PAID':
        return <span className="badge badge-warning">Partially Paid</span>;
      case 'ISSUED':
        return <span className="badge badge-primary">Issued</span>;
      case 'EDIT_REQUESTED':
        return <span className="badge" style={{ backgroundColor: '#8b5cf6', color: '#fff' }}>Edit Requested</span>;
      case 'CANCELLATION_REQUESTED':
        return <span className="badge" style={{ backgroundColor: '#f97316', color: '#fff' }}>Cancel Requested</span>;
      case 'REFUND_REQUESTED':
        return <span className="badge" style={{ backgroundColor: '#ec4899', color: '#fff' }}>Refund Requested</span>;
      case 'PENDING_APPROVAL':
        return <span className="badge badge-info">Pending Approval</span>;
      case 'REFUNDED':
        return <span className="badge badge-danger">Refunded</span>;
      case 'CANCELLED':
        return <span className="badge badge-neutral">Cancelled</span>;
      default:
        return <span className="badge badge-neutral">{status}</span>;
    }
  };

  const totals = calculateTotals();

  const isPendingDecision = (status) =>
      status === 'PENDING_APPROVAL' ||
      status === 'CANCELLATION_REQUESTED' ||
      status === 'REFUND_REQUESTED' ||
      status === 'EDIT_REQUESTED';

  return (
      <div className="fade-in">
        <div className="page-header">
          <div className="page-header-title">
            <h1>Patient Billing & Financial Approvals</h1>
            <p>Generate multi-item invoices, record patient settlements, manage approvals, edit payments, and audit financial changes</p>
          </div>
          {isReceptionist && (
              <div className="page-header-actions">
                <button className="btn btn-primary" onClick={handleOpenCreateModal}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                  Generate New Invoice
                </button>
              </div>
          )}
        </div>

        {/* Tabs */}
        <div className="tabs-header">
          <button
              className={`tab-btn ${activeTab === 'invoices' ? 'active' : ''}`}
              onClick={() => setActiveTab('invoices')}
          >
            Invoices Directory
          </button>
          {isManager && (
              <button
                  className={`tab-btn ${activeTab === 'approvals' ? 'active' : ''}`}
                  onClick={() => setActiveTab('approvals')}
              >
                Manager Approvals Queue
                {approvals.filter((a) => a.status === 'PENDING').length > 0 && (
                    <span className="badge badge-danger" style={{ marginLeft: '6px' }}>
                {approvals.filter((a) => a.status === 'PENDING').length}
              </span>
                )}
              </button>
          )}
          <button
              className={`tab-btn ${activeTab === 'refunds' ? 'active' : ''}`}
              onClick={() => setActiveTab('refunds')}
          >
            Refunds Register
          </button>
          {isManager && (
              <button
                  className={`tab-btn ${activeTab === 'audit' ? 'active' : ''}`}
                  onClick={() => setActiveTab('audit')}
              >
                System Financial Audit Logs
              </button>
          )}
        </div>

        {/* TAB 1: INVOICES DIRECTORY */}
        {activeTab === 'invoices' && (
            <>
              <div className="filter-toolbar">
                <div className="filter-group" style={{ flex: 1, minWidth: '220px' }}>
                  <input
                      type="text"
                      className="form-control"
                      placeholder="Search invoice #, patient, clinician..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="filter-group">
                  <label>Status:</label>
                  <select
                      className="form-select"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ISSUED">Issued (Unpaid)</option>
                    <option value="PARTIALLY_PAID">Partially Paid</option>
                    <option value="PAID">Fully Paid</option>
                    <option value="EDIT_REQUESTED">Edit Requested</option>
                    <option value="CANCELLATION_REQUESTED">Cancellation Requested</option>
                    <option value="REFUND_REQUESTED">Refund Requested</option>
                    <option value="CANCELLED">Cancelled</option>
                    <option value="REFUNDED">Refunded</option>
                  </select>
                </div>

                <button className="btn btn-secondary btn-sm" onClick={fetchInvoices} title="Refresh Invoices">
                  Refresh
                </button>
              </div>

              <div className="card" style={{ padding: 0 }}>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                    <tr>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortInvoices('invoiceNumber')}>
                        Invoice No {invoiceSortField === 'invoiceNumber' ? (invoiceSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortInvoices('patientName')}>
                        Patient {invoiceSortField === 'patientName' ? (invoiceSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th>Treatment / Service</th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortInvoices('issueDate')}>
                        Issue Date {invoiceSortField === 'issueDate' ? (invoiceSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortInvoices('totalAmount')}>
                        Total (Rs.) {invoiceSortField === 'totalAmount' ? (invoiceSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortInvoices('amountPaid')}>
                        Paid (Rs.) {invoiceSortField === 'amountPaid' ? (invoiceSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortInvoices('status')}>
                        Status {invoiceSortField === 'status' ? (invoiceSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                    </thead>
                    <tbody>
                    {loadingInvoices ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                            Loading invoices...
                          </td>
                        </tr>
                    ) : sortedInvoices.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                            No invoices match the specified criteria.
                          </td>
                        </tr>
                    ) : (
                        sortedInvoices.map((inv) => (
                            <tr key={inv.id}>
                              <td>
                                <strong style={{ color: '#2563eb' }}>{inv.invoiceNumber}</strong>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '2px' }}>
                                  {inv.visitId && (
                                      <span className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>Visit #{inv.visitId}</span>
                                  )}
                                  {inv.appointmentId && (
                                      <span className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>Appt #{inv.appointmentId}</span>
                                  )}
                                  {inv.followUpId && (
                                      <span className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>FU #{inv.followUpId}</span>
                                  )}
                                </div>
                                {inv.serviceReference && (
                                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Ref: {inv.serviceReference}</div>
                                )}
                              </td>
                              <td>
                                <div style={{ fontWeight: 600 }}>{inv.patientName}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{inv.patientContact}</div>
                              </td>
                              <td>{inv.treatmentType || 'Wound Care Procedure'}</td>
                              <td>{inv.issueDate}</td>
                              <td style={{ fontWeight: 600 }}>Rs. {inv.totalAmount?.toLocaleString()}</td>
                              <td style={{ color: '#059669' }}>
                                Rs. {inv.amountPaid?.toLocaleString()}
                                {inv.totalRefunded > 0 && (
                                    <div style={{ fontSize: '0.7rem', color: '#dc2626' }}>
                                      Refunded: Rs. {inv.totalRefunded?.toLocaleString()}
                                    </div>
                                )}
                              </td>
                              <td>{getInvoiceStatusBadge(inv.status)}</td>
                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                                  {/* View & Print Receipt Button */}
                                  <button
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => handleOpenReceipt(inv)}
                                      title="View & Download Invoice Receipt"
                                  >
                                    📄 Receipt
                                  </button>

                                  {/* Record Payment Button */}
                                  {inv.balanceDue > 0 &&
                                      inv.status !== 'CANCELLED' &&
                                      inv.status !== 'REFUNDED' &&
                                      !isPendingDecision(inv.status) && (
                                          <button
                                              className="btn btn-primary btn-sm"
                                              onClick={() => handleOpenPayment(inv)}
                                              title="Record Payment"
                                          >
                                            Pay
                                          </button>
                                      )}

                                  {/* Request Approval Button (Refund or Cancel or Edit) */}
                                  {isReceptionist &&
                                      inv.status !== 'CANCELLED' &&
                                      inv.status !== 'REFUNDED' &&
                                      !isPendingDecision(inv.status) && (
                                          <button
                                              className="btn btn-secondary btn-sm"
                                              onClick={() => handleOpenApprovalRequest(inv)}
                                              title="Request Edit/Cancel/Refund Approval"
                                          >
                                            Request Action
                                          </button>
                                      )}

                                  {/* Audit Trail Button */}
                                  <button
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => handleOpenAuditModal(inv)}
                                      title="View Financial Audit Trail"
                                  >
                                    Audit
                                  </button>
                                </div>
                              </td>
                            </tr>
                        ))
                    )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
        )}

        {/* TAB 2: MANAGER APPROVALS QUEUE  */}
        {activeTab === 'approvals' && isManager && (
            <>
              <div className="filter-toolbar">
                <div className="filter-group" style={{ flex: 1, minWidth: '220px' }}>
                  <input
                      type="text"
                      className="form-control"
                      placeholder="Search approval #, invoice, patient, requester, reason..."
                      value={approvalSearchQuery}
                      onChange={(e) => setApprovalSearchQuery(e.target.value)}
                  />
                </div>
                <div className="filter-group">
                  <label>Approval Status:</label>
                  <select
                      className="form-select"
                      value={approvalStatusFilter}
                      onChange={(e) => setApprovalStatusFilter(e.target.value)}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={fetchApprovals}>
                  Refresh Queue
                </button>
              </div>

              <div className="card" style={{ padding: 0 }}>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                    <tr>
                      <th style={{ width: '60px' }}></th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortApprovals('invoiceNumber')}>
                        Invoice No {approvalSortField === 'invoiceNumber' ? (approvalSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortApprovals('patientName')}>
                        Patient {approvalSortField === 'patientName' ? (approvalSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortApprovals('requestType')}>
                        Action Type {approvalSortField === 'requestType' ? (approvalSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortApprovals('amount')}>
                        Amount {approvalSortField === 'amount' ? (approvalSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortApprovals('requestedAt')}>
                        Requested By {approvalSortField === 'requestedAt' ? (approvalSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th>Reason / Justification</th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortApprovals('status')}>
                        Status {approvalSortField === 'status' ? (approvalSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ textAlign: 'right' }}>Review</th>
                    </tr>
                    </thead>
                    <tbody>
                    {loadingApprovals ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                            Loading approval queue...
                          </td>
                        </tr>
                    ) : sortedApprovals.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                            No approval requests in the queue.
                          </td>
                        </tr>
                    ) : (
                        sortedApprovals.map((appr, index) => (
                            <tr key={appr.id}>
                              <td style={{ fontWeight: 600, color: '#64748b' }}>{index + 1}</td>
                              <td>
                                <strong>{appr.invoiceNumber}</strong>
                              </td>
                              <td>{appr.patientName}</td>
                              <td>
                                <span className="badge badge-info">{appr.requestType}</span>
                              </td>
                              <td>Rs. {appr.amount?.toLocaleString()}</td>
                              <td>
                                <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{appr.requestedByStaffName}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                  {appr.requestedAt ? new Date(appr.requestedAt).toLocaleString() : '—'}
                                </div>
                              </td>
                              <td style={{ maxWidth: '250px' }}>
                                <div style={{ fontSize: '0.85rem' }}>{appr.reason}</div>
                                {appr.managerComments && (
                                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                                      <em>Manager Note: {appr.managerComments}</em>
                                    </div>
                                )}
                              </td>
                              <td>
                                {appr.status === 'PENDING' && <span className="badge badge-warning">Pending Review</span>}
                                {appr.status === 'APPROVED' && <span className="badge badge-success">Approved</span>}
                                {appr.status === 'REJECTED' && <span className="badge badge-danger">Rejected</span>}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                {appr.status === 'PENDING' ? (
                                    <button
                                        className="btn btn-primary btn-sm"
                                        onClick={() => handleOpenDecideApproval(appr)}
                                    >
                                      Decide
                                    </button>
                                ) : (
                                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Reviewed</span>
                                )}
                              </td>
                            </tr>
                        ))
                    )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
        )}

        {/* TAB 3: REFUNDS REGISTER (Epic 4) */}
        {activeTab === 'refunds' && (
            <>
              <div className="filter-toolbar">
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', color: '#1e293b' }}>Processed Refunds & Financial Adjustments</h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>Complete audit trail of all approved customer refunds</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={fetchRefunds}>
                  Refresh Refunds
                </button>
              </div>

              <div className="card" style={{ padding: 0 }}>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                    <tr>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortRefunds('refundNumber')}>
                        Refund No {refundSortField === 'refundNumber' ? (refundSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortRefunds('invoiceId')}>
                        Invoice ID {refundSortField === 'invoiceId' ? (refundSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th>Payment ID</th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortRefunds('amount')}>
                        Amount (Rs.) {refundSortField === 'amount' ? (refundSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th>Refund Method</th>
                      <th>Reason / Justification</th>
                      <th>Status</th>
                      <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortRefunds('refundDate')}>
                        Refund Date {refundSortField === 'refundDate' ? (refundSortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                      <th>Processed By</th>
                    </tr>
                    </thead>
                    <tbody>
                    {loadingRefunds ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                            Loading refunds register...
                          </td>
                        </tr>
                    ) : sortedRefunds.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                            No refunds recorded in the system yet.
                          </td>
                        </tr>
                    ) : (
                        sortedRefunds.map((ref) => (
                            <tr key={ref.id}>
                              <td><strong style={{ color: '#dc2626' }}>{ref.refundNumber}</strong></td>
                              <td>#{ref.invoiceId}</td>
                              <td>{ref.paymentId ? `#${ref.paymentId}` : 'General'}</td>
                              <td style={{ fontWeight: 700, color: '#dc2626' }}>
                                Rs. {ref.amount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td><span className="badge badge-neutral">{ref.refundMethod}</span></td>
                              <td style={{ maxWidth: '250px', fontSize: '0.85rem' }}>{ref.reason}</td>
                              <td><span className="badge badge-success">{ref.status}</span></td>
                              <td style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                {ref.refundDate ? new Date(ref.refundDate).toLocaleString() : '—'}
                              </td>
                              <td>{ref.processedByStaffName || 'Branch Manager'}</td>
                            </tr>
                        ))
                    )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
        )}

        {/* TAB 4: SYSTEM AUDIT LOGS  */}
        {activeTab === 'audit' && isManager && (
            <div className="card" style={{ padding: 0 }}>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Invoice ID</th>
                    <th>Action</th>
                    <th>Staff Member</th>
                    <th>Role</th>
                    <th>Approval Status</th>
                    <th>Audit Details</th>
                  </tr>
                  </thead>
                  <tbody>
                  {loadingAudit ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                          Loading system audit logs...
                        </td>
                      </tr>
                  ) : auditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                          No financial audit records found.
                        </td>
                      </tr>
                  ) : (
                      auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td style={{ fontSize: '0.8rem', color: '#64748b' }}>
                              {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                            </td>
                            <td>
                              <strong>#{log.invoiceId}</strong>
                              {log.invoiceNumber && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{log.invoiceNumber}</div>}
                            </td>
                            <td>
                              <span className="badge badge-primary">{log.action}</span>
                            </td>
                            <td>{log.staffName}</td>
                            <td>
                              <span className="badge badge-neutral">{log.staffRole}</span>
                            </td>
                            <td>
                              <span className="badge badge-info">{log.approvalStatus}</span>
                            </td>
                            <td style={{ fontSize: '0.8rem', maxWidth: '350px' }}>
                              {log.previousValue && (
                                  <div style={{ color: '#dc2626' }}>
                                    <strong>Prev:</strong> {log.previousValue}
                                  </div>
                              )}
                              {log.newValue && (
                                  <div style={{ color: '#059669' }}>
                                    <strong>New:</strong> {log.newValue}
                                  </div>
                              )}
                              {log.notes && (
                                  <div style={{ color: '#64748b', fontStyle: 'italic', marginTop: '2px' }}>
                                    Note: {log.notes}
                                  </div>
                              )}
                            </td>
                          </tr>
                      ))
                  )}
                  </tbody>
                </table>
              </div>
            </div>
        )}

        {/* MODAL: Generate Invoice  */}
        <Modal
            isOpen={isCreateModalOpen}
            onClose={() => setIsCreateModalOpen(false)}
            title="Generate Patient Invoice"
            size="lg"
            footer={
              <>
                <button className="btn btn-secondary" onClick={() => setIsCreateModalOpen(false)} disabled={submitting}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleCreateInvoice} disabled={submitting}>
                  {submitting ? 'Generating Invoice...' : `Generate Invoice (Rs. ${totals.total.toFixed(2)})`}
                </button>
              </>
            }
        >
          <form onSubmit={handleCreateInvoice}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.6rem' }}>
              Patient & Doctor
            </div>
            {/* Patient Selection Row */}
            <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Select Registered Patient *</label>
                <select
                    className="form-select"
                    value={createInvoiceForm.patientId || ''}
                    onChange={(e) => handleSelectPatient(e.target.value)}
                >
                  <option value="">-- Choose Registered Patient (or enter details below) --</option>
                  {availablePatients.map((p) => (
                      <option key={p.patientId} value={p.patientId}>
                        {p.patientId} - {getPatientFullName(p)}
                      </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Attending Doctor *</label>
                <select
                    className="form-select"
                    value={createInvoiceForm.doctorId || ''}
                    onChange={(e) => handleSelectDoctor(e.target.value)}
                >
                  <option value="">-- Choose Doctor --</option>
                  {availableDoctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName}
                      </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.6rem' }}>
              Link to a Visit <span style={{ textTransform: 'none', fontWeight: 500, color: '#94a3b8' }}>(optional)</span>
            </div>
            {/* Clinical Treatment / Visit Linkage Row  */}
            {patientTreatments.length > 0 && (
                <div
                    style={{
                      backgroundColor: '#f1f5f9',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      marginBottom: '1rem',
                    }}
                >
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                    🔗 Link Existing Clinical Treatment / Procedure Session:
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <select
                        className="form-select"
                        style={{ flex: 1, fontSize: '0.85rem' }}
                        value={createInvoiceForm.visitId || ''}
                        onChange={(e) => handleSelectTreatment(e.target.value)}
                    >
                      <option value="">-- None / Manual Treatment Entry --</option>
                      {patientTreatments.map((t) => (
                          <option key={t.id} value={t.id}>
                            TRT-{t.id} • {t.treatmentType} ({t.woundType}) • Dr. {t.doctorName} • Rs. {t.cost} ({t.treatmentDate})
                          </option>
                      ))}
                    </select>
                    {createInvoiceForm.visitId && (
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              const trt = patientTreatments.find(t => String(t.id) === String(createInvoiceForm.visitId));
                              handleLinkTreatmentItem(trt);
                            }}
                        >
                          + Add Procedure Cost
                        </button>
                    )}
                  </div>
                </div>
            )}
            {/* Follow-up / Appointment Linkage Row  */}
            <div
                style={{
                  backgroundColor: '#f8fafc',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  marginBottom: '1rem',
                  display: 'grid',
                  gridTemplateColumns: patientFollowUps.length > 0 ? '1fr 1fr' : '1fr',
                  gap: '12px',
                }}
            >
              {patientFollowUps.length > 0 && (
                  <div>
                    <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                      📅 Link Care Continuity Follow-up:
                    </label>
                    <select
                        className="form-select"
                        style={{ fontSize: '0.85rem' }}
                        value={createInvoiceForm.followUpId || ''}
                        onChange={(e) => handleSelectFollowUp(e.target.value)}
                    >
                      <option value="">-- None / No Follow-up --</option>
                      {patientFollowUps.map((f) => (
                          <option key={f.id} value={f.id}>
                            FU-{f.id} • {f.woundType} ({f.scheduledDate}) • {f.status}
                          </option>
                      ))}
                    </select>
                  </div>
              )}
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
                  Appointment ID (Optional):
                </label>
                <input
                    type="number"
                    className="form-control"
                    placeholder="e.g. 101"
                    value={createInvoiceForm.appointmentId || ''}
                    onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, appointmentId: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.6rem' }}>
              Patient Details
            </div>
            <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
              <div className="form-group">
                <label className="form-label">Age *</label>
                <input
                    type="text"
                    className="form-control"
                    placeholder="Age"
                    value={createInvoiceForm.age || ''}
                    onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, age: e.target.value })}
                    required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Number</label>
                <input
                    type="text"
                    className="form-control"
                    placeholder="+94 77 ..."
                    value={createInvoiceForm.patientContact}
                    onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, patientContact: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Service Reference</label>
                <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. TRT-1001 / Session 1"
                    value={createInvoiceForm.serviceReference || ''}
                    onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, serviceReference: e.target.value })}
                />
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.6rem' }}>
              Treatment & Billing Period
            </div>
            <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
              <div className="form-group">
                <label className="form-label">Treatment / Procedure *</label>
                <input
                    type="text"
                    className="form-control"
                    value={createInvoiceForm.treatmentType}
                    onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, treatmentType: e.target.value })}
                    required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Issue Date *</label>
                <input
                    type="date"
                    className="form-control"
                    value={createInvoiceForm.issueDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => {
                      const newIssueDate = e.target.value;
                      setCreateInvoiceForm((prev) => ({
                        ...prev,
                        issueDate: newIssueDate,
                        dueDate: prev.dueDate && prev.dueDate < newIssueDate ? newIssueDate : prev.dueDate,
                      }));
                    }}
                    required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date *</label>
                <input
                    type="date"
                    className="form-control"
                    value={createInvoiceForm.dueDate}
                    min={createInvoiceForm.issueDate || new Date().toISOString().split('T')[0]}
                    onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, dueDate: e.target.value })}
                    required
                />
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.6rem' }}>
              Invoice Items
            </div>

            {/* Quick Item Presets */}
            <div style={{ marginTop: '0.75rem', marginBottom: '0.5rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '0.4rem' }}>
                Quick add a common procedure:
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                    onClick={() => handleAddPresetItem('Clinical Wound Assessment & Staging', 3500)}
                >
                  + Assessment (Rs. 3.5k)
                </button>
                <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                    onClick={() => handleAddPresetItem('Surgical Debridement (Specialist Session)', 8000)}
                >
                  + Debridement (Rs. 8k)
                </button>
                <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                    onClick={() => handleAddPresetItem('Antimicrobial Silver Alginate Dressing Pad', 1500)}
                >
                  + Silver Dressing (Rs. 1.5k)
                </button>
                <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                    onClick={() => handleAddPresetItem('Multi-layer Compression Bandaging System', 6000)}
                >
                  + Compression (Rs. 6k)
                </button>
                <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                    onClick={() => handleAddPresetItem('NPWT Negative Pressure Wound Therapy Session', 18000)}
                >
                  + NPWT (Rs. 18k)
                </button>
              </div>
            </div>

            {/* Line Items Table */}
            <div style={{ marginTop: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <strong style={{ fontSize: '0.9rem' }}>Invoice Line Items *</strong>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddItem}>
                  + Add Item
                </button>
              </div>

              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                  <tr>
                    <th>Description</th>
                    <th style={{ width: '90px' }}>Qty</th>
                    <th style={{ width: '130px' }}>Unit Price (Rs.)</th>
                    <th style={{ width: '120px' }}>Total (Rs.)</th>
                    <th style={{ width: '50px' }}></th>
                  </tr>
                  </thead>
                  <tbody>
                  {createInvoiceForm.items.map((item, idx) => (
                      <tr key={idx}>
                        <td>
                          <input
                              type="text"
                              className="form-control"
                              placeholder="e.g. Silver dressing pack"
                              value={item.description}
                              onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                              required
                          />
                        </td>
                        <td>
                          <input
                              type="number"
                              className="form-control"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(idx, 'quantity', parseInt(e.target.value) || 1)}
                              required
                          />
                        </td>
                        <td>
                          <input
                              type="number"
                              className="form-control"
                              min="0"
                              step="0.01"
                              value={item.unitPrice}
                              onChange={(e) => handleItemChange(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                              required
                          />
                        </td>
                        <td style={{ fontWeight: 600 }}>
                          Rs. {((item.quantity || 0) * (item.unitPrice || 0)).toFixed(2)}
                        </td>
                        <td>
                          <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleRemoveItem(idx)}
                          >
                            &times;
                          </button>
                        </td>
                      </tr>
                  ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.6rem', marginTop: '1.5rem' }}>
              Discount, Tax & Total
            </div>
            {/* Financial Totals Calculation Box */}
            <div className="grid-2" style={{ alignItems: 'flex-end' }}>
              <div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Discount Amount (Rs.)</label>
                    <input
                        type="number"
                        className="form-control"
                        min="0"
                        step="0.01"
                        value={createInvoiceForm.discount}
                        onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, discount: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tax Rate (%)</label>
                    <input
                        type="number"
                        className="form-control"
                        min="0"
                        max="100"
                        step="0.1"
                        value={createInvoiceForm.taxRate}
                        onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, taxRate: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div
                  style={{
                    backgroundColor: '#f8fafc',
                    padding: '1rem',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.85rem',
                  }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Subtotal:</span>
                  <strong>Rs. {totals.subtotal.toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', color: '#dc2626' }}>
                  <span>Discount:</span>
                  <span>- Rs. {totals.discount.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span>Tax ({createInvoiceForm.taxRate}%):</span>
                  <span>+ Rs. {totals.tax.toFixed(2)}</span>
                </div>
                <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      paddingTop: '6px',
                      borderTop: '1px solid #cbd5e1',
                      fontSize: '1.05rem',
                      fontWeight: 700,
                      color: '#2563eb',
                    }}
                >
                  <span>Grand Total:</span>
                  <span>Rs. {totals.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '0.6rem', marginTop: '1.5rem' }}>
              Payment at Billing
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Payment Status</label>
                <select
                    className="form-control"
                    value={createInvoiceForm.paymentMode || 'UNPAID'}
                    onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, paymentMode: e.target.value, initialPaymentAmount: '' })}
                >
                  <option value="UNPAID">Unpaid (pay later)</option>
                  <option value="PARTIAL">Partial payment now</option>
                  <option value="FULL">Paid in full now</option>
                </select>
              </div>
              {(createInvoiceForm.paymentMode === 'PARTIAL' || createInvoiceForm.paymentMode === 'FULL') && (
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select
                        className="form-control"
                        value={createInvoiceForm.paymentMethod}
                        onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, paymentMethod: e.target.value })}
                    >
                      <option value="CASH">Cash</option>
                      <option value="CREDIT_CARD">Credit Card</option>
                      <option value="DEBIT_CARD">Debit Card</option>
                      <option value="INSURANCE">Insurance</option>
                      <option value="ONLINE_TRANSFER">Online Transfer</option>
                    </select>
                  </div>
              )}
            </div>
            {createInvoiceForm.paymentMode === 'PARTIAL' && (
                <div className="form-group">
                  <label className="form-label">Amount Paid Now (Rs.)</label>
                  <input
                      type="number"
                      className="form-control"
                      min="0.01"
                      step="0.01"
                      placeholder={`Less than ${totals.total.toFixed(2)}`}
                      value={createInvoiceForm.initialPaymentAmount}
                      onChange={(e) => setCreateInvoiceForm({ ...createInvoiceForm, initialPaymentAmount: e.target.value })}
                  />
                </div>
            )}
          </form>
        </Modal>

        {/* MODAL: Record Payment  */}
        <Modal
            isOpen={isPaymentModalOpen}
            onClose={() => setIsPaymentModalOpen(false)}
            title={`Record Settlement: Invoice ${selectedInvoice?.invoiceNumber}`}
            footer={
              <>
                <button className="btn btn-secondary" onClick={() => setIsPaymentModalOpen(false)} disabled={submitting}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleRecordPayment} disabled={submitting}>
                  {submitting ? 'Recording...' : 'Submit Payment'}
                </button>
              </>
            }
        >
          <form onSubmit={handleRecordPayment}>
            <div
                style={{
                  backgroundColor: '#eff6ff',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #bfdbfe',
                  marginBottom: '1.25rem',
                  fontSize: '0.875rem',
                }}
            >
              <div>Patient: <strong>{selectedInvoice?.patientName}</strong></div>
              <div>Total Invoice Amount: <strong>Rs. {selectedInvoice?.totalAmount?.toLocaleString()}</strong></div>
              <div>Already Paid: <strong style={{ color: '#059669' }}>Rs. {selectedInvoice?.amountPaid?.toLocaleString()}</strong></div>
              {selectedInvoice?.totalRefunded > 0 && (
                  <div>Refunded to Date: <strong style={{ color: '#dc2626' }}>Rs. {selectedInvoice?.totalRefunded?.toLocaleString()}</strong></div>
              )}
              <div style={{ fontSize: '1rem', marginTop: '4px' }}>
                Outstanding Balance: <strong style={{ color: '#dc2626' }}>Rs. {selectedInvoice?.balanceDue?.toLocaleString()}</strong>
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Payment Amount (Rs.) *</label>
                <input
                    type="number"
                    className="form-control"
                    min="0.01"
                    step="0.01"
                    max={selectedInvoice?.balanceDue}
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method *</label>
                <select
                    className="form-select"
                    value={paymentForm.paymentMethod}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                >
                  <option value="CASH">Cash</option>
                  <option value="CREDIT_CARD">Credit Card</option>
                  <option value="DEBIT_CARD">Debit Card</option>
                  <option value="ONLINE_TRANSFER">Online Bank Transfer</option>
                  <option value="INSURANCE">Insurance Claim Settlement</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Transaction Reference / Receipt No</label>
              <input
                  type="text"
                  className="form-control"
                  value={paymentForm.transactionReference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <input
                  type="text"
                  className="form-control"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
              />
            </div>
          </form>
        </Modal>

        {/* MODAL: Edit Payment  */}
        <Modal
            isOpen={isEditPaymentModalOpen}
            onClose={() => setIsEditPaymentModalOpen(false)}
            title={`Edit Settlement Payment #${selectedPaymentToEdit?.id}`}
            footer={
              <>
                <button className="btn btn-secondary" onClick={() => setIsEditPaymentModalOpen(false)} disabled={submitting}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleEditPaymentSubmit} disabled={submitting}>
                  {submitting ? 'Saving Changes...' : 'Save Payment Changes'}
                </button>
              </>
            }
        >
          <form onSubmit={handleEditPaymentSubmit}>
            <div
                style={{
                  backgroundColor: '#fef3c7',
                  padding: '0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #fde68a',
                  marginBottom: '1.25rem',
                  fontSize: '0.85rem',
                  color: '#92400e',
                }}
            >
              <div>Invoice: <strong>{selectedInvoice?.invoiceNumber}</strong> • Patient: <strong>{selectedInvoice?.patientName}</strong></div>
              <div>Adjusting this payment will automatically recalculate the invoice's total paid amount and remaining balance.</div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Payment Amount (Rs.) *</label>
                <input
                    type="number"
                    className="form-control"
                    min="0.01"
                    step="0.01"
                    value={editPaymentForm.amount}
                    onChange={(e) => setEditPaymentForm({ ...editPaymentForm, amount: e.target.value })}
                    required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method *</label>
                <select
                    className="form-select"
                    value={editPaymentForm.paymentMethod}
                    onChange={(e) => setEditPaymentForm({ ...editPaymentForm, paymentMethod: e.target.value })}
                >
                  <option value="CASH">Cash</option>
                  <option value="CREDIT_CARD">Credit Card</option>
                  <option value="DEBIT_CARD">Debit Card</option>
                  <option value="ONLINE_TRANSFER">Online Bank Transfer</option>
                  <option value="INSURANCE">Insurance Claim Settlement</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Transaction Reference</label>
              <input
                  type="text"
                  className="form-control"
                  value={editPaymentForm.transactionReference}
                  onChange={(e) => setEditPaymentForm({ ...editPaymentForm, transactionReference: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Modification Notes / Justification</label>
              <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Corrected POS receipt slip reference"
                  value={editPaymentForm.notes}
                  onChange={(e) => setEditPaymentForm({ ...editPaymentForm, notes: e.target.value })}
              />
            </div>
          </form>
        </Modal>

        {/* MODAL: Request Approval  */}
        <Modal
            isOpen={isRequestApprovalModalOpen}
            onClose={() => setIsRequestApprovalModalOpen(false)}
            title={`Request Manager Approval: Invoice ${selectedInvoice?.invoiceNumber}`}
            footer={
              <>
                <button className="btn btn-secondary" onClick={() => setIsRequestApprovalModalOpen(false)} disabled={submitting}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={handleSubmitApprovalRequest} disabled={submitting}>
                  {submitting ? 'Submitting Request...' : 'Submit to Manager'}
                </button>
              </>
            }
        >
          <form onSubmit={handleSubmitApprovalRequest}>
            <div className="form-group">
              <label className="form-label">Action Type *</label>
              <select
                  className="form-select"
                  value={approvalRequestForm.requestType}
                  onChange={(e) => setApprovalRequestForm({ ...approvalRequestForm, requestType: e.target.value })}
              >
                <option value="REFUND">Refund</option>
                <option value="CANCELLATION">Invoice Cancellation</option>
                <option value="EDIT">Invoice Revision / Edit</option>
              </select>
            </div>

            {approvalRequestForm.requestType === 'REFUND' && (
                <div
                    style={{
                      backgroundColor: '#eff6ff',
                      padding: '0.85rem',
                      borderRadius: '8px',
                      border: '1px solid #bfdbfe',
                      marginBottom: '1rem',
                      fontSize: '0.85rem',
                    }}
                >
                  <div>Total Paid: <strong>Rs. {selectedInvoice?.amountPaid?.toLocaleString()}</strong></div>
                  <div>Already Refunded: <strong style={{ color: '#dc2626' }}>Rs. {(selectedInvoice?.totalRefunded || 0)?.toLocaleString()}</strong></div>
                  <div style={{ marginTop: '4px', color: '#1e40af', fontWeight: 600 }}>
                    Eligible Max Refund: Rs. {Math.max(0, (selectedInvoice?.amountPaid || 0) - (selectedInvoice?.totalRefunded || 0))?.toLocaleString()}
                  </div>

                  <div className="form-group" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
                    <label className="form-label">Requested Refund Amount (Rs.) *</label>
                    <input
                        type="number"
                        className="form-control"
                        min="0.01"
                        step="0.01"
                        max={Math.max(0, (selectedInvoice?.amountPaid || 0) - (selectedInvoice?.totalRefunded || 0))}
                        value={approvalRequestForm.refundAmount}
                        onChange={(e) => setApprovalRequestForm({ ...approvalRequestForm, refundAmount: e.target.value })}
                        required
                    />
                  </div>
                </div>
            )}

            {approvalRequestForm.requestType === 'CANCELLATION' && (
                <div
                    style={{
                      backgroundColor: '#fff7ed',
                      padding: '0.85rem',
                      borderRadius: '8px',
                      border: '1px solid #fed7aa',
                      marginBottom: '1rem',
                      fontSize: '0.85rem',
                      color: '#9a3412',
                    }}
                >
                  ⚠️ Cancelling this invoice will transition its status to <strong>CANCELLED</strong> and zero out any outstanding balance.
                </div>
            )}

            <div className="form-group">
              <label className="form-label">Clinical / Administrative Justification Reason *</label>
              <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Provide detailed explanation for this financial modification..."
                  value={approvalRequestForm.reason}
                  onChange={(e) => setApprovalRequestForm({ ...approvalRequestForm, reason: e.target.value })}
                  required
              ></textarea>
            </div>
          </form>
        </Modal>

        {/* MODAL: Decide Approval  */}
        <Modal
            isOpen={isDecideApprovalModalOpen}
            onClose={() => setIsDecideApprovalModalOpen(false)}
            title={`Review Request #${selectedApproval?.id}: Invoice ${selectedApproval?.invoiceNumber}`}
            footer={
              <>
                <button className="btn btn-secondary" onClick={() => setIsDecideApprovalModalOpen(false)} disabled={submitting}>
                  Cancel
                </button>
                <button
                    className={`btn ${decisionForm.status === 'APPROVED' ? 'btn-success' : 'btn-danger'}`}
                    onClick={handleDecideApproval}
                    disabled={submitting}
                >
                  {submitting ? 'Recording...' : `Confirm ${decisionForm.status}`}
                </button>
              </>
            }
        >
          <form onSubmit={handleDecideApproval}>
            <div
                style={{
                  backgroundColor: '#f8fafc',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  marginBottom: '1.25rem',
                  fontSize: '0.85rem',
                }}
            >
              <div>Action Type: <strong>{selectedApproval?.requestType}</strong></div>
              <div>Patient: <strong>{selectedApproval?.patientName}</strong></div>
              <div>Amount: <strong>Rs. {selectedApproval?.amount?.toLocaleString()}</strong></div>
              <div>Requested By: <strong>{selectedApproval?.requestedByStaffName}</strong></div>
              <div style={{ marginTop: '6px' }}>
                Reason: <em>"{selectedApproval?.reason}"</em>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Manager Decision *</label>
              <select
                  className="form-select"
                  value={decisionForm.status}
                  onChange={(e) => setDecisionForm({ ...decisionForm, status: e.target.value })}
              >
                <option value="APPROVED">APPROVE REQUEST</option>
                <option value="REJECTED">REJECT REQUEST</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Manager Comments / Audit Note</label>
              <textarea
                  className="form-control"
                  rows={2}
                  value={decisionForm.managerComments}
                  onChange={(e) => setDecisionForm({ ...decisionForm, managerComments: e.target.value })}
              ></textarea>
            </div>
          </form>
        </Modal>

        {/* MODAL: Invoice Audit Trail  */}
        <Modal
            isOpen={isAuditModalOpen}
            onClose={() => setIsAuditModalOpen(false)}
            title={`Audit Trail: Invoice ${selectedInvoice?.invoiceNumber}`}
            size="lg"
            footer={
              <button className="btn btn-secondary" onClick={() => setIsAuditModalOpen(false)}>
                Close
              </button>
            }
        >
          {selectedInvoiceAudit === null ? (
              <p>Loading audit trail...</p>
          ) : selectedInvoiceAudit.length === 0 ? (
              <p>No audit entries recorded for this invoice yet.</p>
          ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Staff Member</th>
                    <th>Role</th>
                    <th>Approval</th>
                    <th>State Changes</th>
                  </tr>
                  </thead>
                  <tbody>
                  {selectedInvoiceAudit.map((log) => (
                      <tr key={log.id}>
                        <td style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                        </td>
                        <td>
                          <span className="badge badge-primary">{log.action}</span>
                        </td>
                        <td>{log.staffName}</td>
                        <td>
                          <span className="badge badge-neutral">{log.staffRole}</span>
                        </td>
                        <td>
                          <span className="badge badge-info">{log.approvalStatus}</span>
                        </td>
                        <td style={{ fontSize: '0.75rem', maxWidth: '300px' }}>
                          {log.previousValue && <div style={{ color: '#dc2626' }}><strong>Before:</strong> {log.previousValue}</div>}
                          {log.newValue && <div style={{ color: '#059669' }}><strong>After:</strong> {log.newValue}</div>}
                        </td>
                      </tr>
                  ))}
                  </tbody>
                </table>
              </div>
          )}
        </Modal>

        {/* MODAL: Printable Invoice Receipt  */}
        <Modal
            isOpen={isReceiptModalOpen}
            onClose={() => setIsReceiptModalOpen(false)}
            title={`Invoice Receipt: ${selectedReceipt?.invoiceNumber}`}
            size="lg"
            footer={
              <>
                <button className="btn btn-secondary" onClick={() => setIsReceiptModalOpen(false)}>
                  Close
                </button>
                <button
                    type="button"
                    className="btn btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    onClick={() => handleDownloadPdf(selectedReceipt, receiptPayments)}
                >
                  <span>📥</span>
                  <span>Download PDF</span>
                </button>
              </>
            }
        >
          {selectedReceipt && (
              <div style={{ padding: '0.5rem 0', fontFamily: 'inherit' }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #2563eb', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
                  <div>
                    <h2 style={{ color: '#1e3a8a', margin: 0, fontSize: '1.4rem' }}>GlobeCare Medical Center</h2>
                    <div style={{ color: '#64748b', fontSize: '0.85rem' }}>Specialized Smart Wound Care & Tissue Healing</div>
                    <div style={{ color: '#64748b', fontSize: '0.8rem' }}>Hotline: +94 11 234 5678 • Email: billing@globecare.lk</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>{selectedReceipt.invoiceNumber}</div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Date: {selectedReceipt.issueDate}</div>
                    <div style={{ marginTop: '4px' }}>{getInvoiceStatusBadge(selectedReceipt.status)}</div>
                  </div>
                </div>

                {/* Patient & Doctor Details */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '8px', marginBottom: '1.25rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Billed To Patient</div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>{selectedReceipt.patientName}</div>
                    <div style={{ fontSize: '0.85rem', color: '#475569' }}>Contact: {selectedReceipt.patientContact || '—'}</div>
                    <div style={{ fontSize: '0.85rem', color: '#475569' }}>Treatment: <strong>{selectedReceipt.treatmentType || 'General Wound Care'}</strong></div>
                    {selectedReceipt.serviceReference && (
                        <div style={{ fontSize: '0.8rem', color: '#2563eb' }}>Linked Clinical Visit: <strong>{selectedReceipt.serviceReference}</strong></div>
                    )}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                      {selectedReceipt.visitId && (
                          <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>Visit #{selectedReceipt.visitId}</span>
                      )}
                      {selectedReceipt.appointmentId && (
                          <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>Appt #{selectedReceipt.appointmentId}</span>
                      )}
                      {selectedReceipt.followUpId && (
                          <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>Follow-up #{selectedReceipt.followUpId}</span>
                      )}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Clinical Staff</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{selectedReceipt.doctorName || 'Attending Doctor'}</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Billed By: {selectedReceipt.createdByStaffName || 'Reception Desk'}</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Due Date: {selectedReceipt.dueDate || '—'}</div>
                  </div>
                </div>

                {/* Line Items Table */}
                <div className="table-responsive" style={{ marginBottom: '1.25rem' }}>
                  <table className="data-table">
                    <thead>
                    <tr>
                      <th>Item Description</th>
                      <th style={{ textAlign: 'center', width: '80px' }}>Qty</th>
                      <th style={{ textAlign: 'right', width: '130px' }}>Rate (Rs.)</th>
                      <th style={{ textAlign: 'right', width: '140px' }}>Amount (Rs.)</th>
                    </tr>
                    </thead>
                    <tbody>
                    {selectedReceipt.items && selectedReceipt.items.length > 0 ? (
                        selectedReceipt.items.map((it, i) => (
                            <tr key={i}>
                              <td>{it.description}</td>
                              <td style={{ textAlign: 'center' }}>{it.quantity}</td>
                              <td style={{ textAlign: 'right' }}>{it.unitPrice?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                              <td style={{ textAlign: 'right', fontWeight: 600 }}>{it.totalPrice?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                          <td colSpan={4} style={{ textAlign: 'center', color: '#64748b' }}>Clinical Wound Care Services</td>
                        </tr>
                    )}
                    </tbody>
                  </table>
                </div>

                {/* Totals Summary */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.5rem' }}>
                  <div style={{ width: '280px', fontSize: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                      <span>Subtotal:</span>
                      <strong>Rs. {selectedReceipt.subtotal?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                    </div>
                    {selectedReceipt.discount > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#dc2626' }}>
                          <span>Discount:</span>
                          <span>- Rs. {selectedReceipt.discount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                    )}
                    {selectedReceipt.tax > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                          <span>Tax:</span>
                          <span>+ Rs. {selectedReceipt.tax?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '2px solid #cbd5e1', fontSize: '1.1rem', fontWeight: 700, color: '#1e3a8a' }}>
                      <span>Grand Total:</span>
                      <span>Rs. {selectedReceipt.totalAmount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#059669' }}>
                      <span>Total Paid:</span>
                      <span>Rs. {selectedReceipt.amountPaid?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                    {selectedReceipt.totalRefunded > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#dc2626' }}>
                          <span>Total Refunded:</span>
                          <span>Rs. {selectedReceipt.totalRefunded?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: '1px dashed #cbd5e1', fontSize: '1rem', fontWeight: 700, color: selectedReceipt.balanceDue > 0 ? '#dc2626' : '#64748b' }}>
                      <span>Balance Due:</span>
                      <span>Rs. {selectedReceipt.balanceDue?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                {/* Payments History on this invoice */}
                {receiptPayments && receiptPayments.length > 0 && (
                    <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem', marginBottom: '1.25rem' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#475569', marginBottom: '0.5rem' }}>
                        Settlement & Payment History
                      </div>
                      <table className="data-table" style={{ fontSize: '0.8rem' }}>
                        <thead>
                        <tr>
                          <th>Date / Time</th>
                          <th>Method</th>
                          <th>Reference #</th>
                          <th>Status</th>
                          <th>Recorded By</th>
                          <th style={{ textAlign: 'right' }}>Amount</th>
                          <th style={{ textAlign: 'right', width: '80px' }}>Action</th>
                        </tr>
                        </thead>
                        <tbody>
                        {receiptPayments.map((pay) => (
                            <tr key={pay.id}>
                              <td>{pay.paymentDate ? new Date(pay.paymentDate).toLocaleString() : '—'}</td>
                              <td><span className="badge badge-success">{pay.paymentMethod}</span></td>
                              <td>{pay.transactionReference || '—'}</td>
                              <td><span className="badge badge-neutral">{pay.status || 'COMPLETED'}</span></td>
                              <td>{pay.recordedByStaffName || 'Reception'}</td>
                              <td style={{ textAlign: 'right', fontWeight: 600 }}>
                                Rs. {pay.amount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                {selectedReceipt.status !== 'CANCELLED' && selectedReceipt.status !== 'REFUNDED' && (
                                    <button
                                        className="btn btn-secondary btn-sm"
                                        style={{ fontSize: '0.75rem', padding: '2px 6px' }}
                                        onClick={() => handleOpenEditPayment(pay, selectedReceipt)}
                                        title="Edit recorded payment details"
                                    >
                                      ✏️ Edit
                                    </button>
                                )}
                              </td>
                            </tr>
                        ))}
                        </tbody>
                      </table>
                    </div>
                )}

                {/* Refunds History on this invoice */}
                {receiptRefunds && receiptRefunds.length > 0 && (
                    <div style={{ borderTop: '1px solid #fecaca', paddingTop: '1rem', backgroundColor: '#fef2f2', padding: '1rem', borderRadius: '8px' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#991b1b', marginBottom: '0.5rem' }}>
                        💸 Refunds & Adjustments Processed
                      </div>
                      <table className="data-table" style={{ fontSize: '0.8rem' }}>
                        <thead>
                        <tr>
                          <th>Refund No</th>
                          <th>Date</th>
                          <th>Method</th>
                          <th>Reason</th>
                          <th>Approved By</th>
                          <th style={{ textAlign: 'right' }}>Refund Amount</th>
                        </tr>
                        </thead>
                        <tbody>
                        {receiptRefunds.map((ref) => (
                            <tr key={ref.id}>
                              <td><strong style={{ color: '#dc2626' }}>{ref.refundNumber}</strong></td>
                              <td>{ref.refundDate ? new Date(ref.refundDate).toLocaleString() : '—'}</td>
                              <td><span className="badge badge-neutral">{ref.refundMethod}</span></td>
                              <td style={{ maxWidth: '200px' }}>{ref.reason}</td>
                              <td>{ref.processedByStaffName || 'Branch Manager'}</td>
                              <td style={{ textAlign: 'right', fontWeight: 700, color: '#dc2626' }}>
                                Rs. {ref.amount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                        ))}
                        </tbody>
                      </table>
                    </div>
                )}
              </div>
          )}
        </Modal>
      </div>
  );
}