import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../common/api/apiClient';

// Slim KPI card used only on this page (the shared StatCard is left untouched).
function CompactStat({ title, value, subtext, color }) {
  return (
      <div
          style={{
            background: 'var(--color-surface, #fff)',
            border: '1px solid var(--color-border)',
            borderLeft: `3px solid ${color}`,
            borderRadius: 'var(--radius-md)',
            padding: '0.65rem 0.9rem',
            minWidth: 0,
          }}
      >
        <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.03em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {title}
        </div>
        <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1.3, whiteSpace: 'nowrap' }}>
          {value}
        </div>
        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {subtext}
        </div>
      </div>
  );
}

const STAT_GRID = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' };
const plural = (n, one, many) => `${n} ${Number(n) === 1 ? one : many}`;

export default function ReportsPage({ onShowToast }) {
  const [reportType, setReportType] = useState('PATIENT'); // 'PATIENT', 'REVENUE', 'TREATMENT'

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('ALL');
  const [doctorId, setDoctorId] = useState('');
  const [woundType, setWoundType] = useState('ALL');

  // Report Data
  const [patientData, setPatientData] = useState(null);
  const [revenueData, setRevenueData] = useState(null);
  const [treatmentData, setTreatmentData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Doctor list for the Treatment report's doctor filter. This used to be a
  // free-text numeric box where the user had to already know the doctor's
  // raw ID; it's now backed by the real staff list (role=DOCTOR) so the
  // filter is a dropdown of actual clinicians, same fix already applied to
  // Doctor Availability and Appointment Management.
  const [doctors, setDoctors] = useState([]);
  const [doctorsError, setDoctorsError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiClient.getBillingDoctors();
        if (!cancelled && res?.success && Array.isArray(res.data)) {
          setDoctors(res.data);
        }
      } catch (err) {
        if (!cancelled) setDoctorsError('Could not load the doctor list.');
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // These reports summarize data that already happened (patients already
  // registered, invoices already issued, treatments already performed), so
  // the filters need to accept PAST dates — a report for "last month" is
  // the normal case, not an edge case. There is intentionally no "can't be
  // earlier than today" floor here (an earlier version of this page had
  // one, which made it impossible to ever select a historical date range).
  // The only real constraint is that the end date can't be before the start.
  const handleStartDateChange = (e) => {
    const newStart = e.target.value;
    setStartDate(newStart);
    // If end date is already set and earlier than the new start date, bump it up to match.
    if (endDate && newStart && endDate < newStart) {
      setEndDate(newStart);
    }
  };

  const handleEndDateChange = (e) => {
    const newEnd = e.target.value;
    if (newEnd && startDate && newEnd < startDate) {
      onShowToast?.({
        type: 'warning',
        title: 'Invalid Date Range',
        message: 'End date cannot be earlier than start date.',
      });
      return;
    }
    setEndDate(newEnd);
  };

  const fetchReport = useCallback(async () => {
    if (startDate && endDate && endDate < startDate) {
      onShowToast?.({
        type: 'warning',
        title: 'Invalid Date Range',
        message: 'End date cannot be earlier than start date.',
      });
      return;
    }
    setLoading(true);
    try {
      if (reportType === 'PATIENT') {
        const res = await apiClient.getPatientReport({ startDate, endDate });
        if (res?.success) setPatientData(res.data);
      } else if (reportType === 'REVENUE') {
        const res = await apiClient.getRevenueReport({ startDate, endDate, status });
        if (res?.success) setRevenueData(res.data);
      } else if (reportType === 'TREATMENT') {
        const res = await apiClient.getTreatmentReport({ startDate, endDate, doctorId, woundType });
        if (res?.success) setTreatmentData(res.data);
      }
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Report Generation Failed', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [reportType, startDate, endDate, status, doctorId, woundType, onShowToast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCsv = async () => {
    try {
      onShowToast?.({ type: 'info', title: 'Exporting', message: `Generating and downloading ${reportType} CSV report...` });
      await apiClient.downloadReportCsv(reportType, { startDate, endDate });
      onShowToast?.({ type: 'success', title: 'Export Complete', message: `${reportType} CSV downloaded successfully.` });
    } catch (err) {
      onShowToast?.({ type: 'error', title: 'Export Failed', message: err.message });
    }
  };

  return (
      <div className="fade-in">
        <div className="page-header">
          <div className="page-header-title">
            <h1>Clinic Performance Reports</h1>
            <p>Generate filtered clinical, financial, and patient population summaries for operational decision-making</p>
          </div>
          <div className="page-header-actions">
            <button className="btn btn-primary btn-sm" onClick={handleExportCsv} title="Export current report to CSV">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '5px', verticalAlign: 'middle' }}>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              Export CSV
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs-header">
          <button
              className={`tab-btn ${reportType === 'PATIENT' ? 'active' : ''}`}
              onClick={() => setReportType('PATIENT')}
          >
            Patient Demographics Report
          </button>
          <button
              className={`tab-btn ${reportType === 'REVENUE' ? 'active' : ''}`}
              onClick={() => setReportType('REVENUE')}
          >
            Revenue & Financial Report
          </button>
          <button
              className={`tab-btn ${reportType === 'TREATMENT' ? 'active' : ''}`}
              onClick={() => setReportType('TREATMENT')}
          >
            Clinical Treatment Report
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="filter-toolbar" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '0.75rem', padding: '0.75rem 1rem', marginBottom: '1.25rem', background: 'var(--color-surface, #fff)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)' }}>
          <div className="filter-group">
            <label>From</label>
            <input
                type="date"
                className="form-control"
                value={startDate}
                max={endDate || undefined}
                onChange={handleStartDateChange}
                title={endDate ? `Start date cannot be after ${endDate}` : 'Select a start date'}
            />
          </div>

          <div className="filter-group">
            <label>To</label>
            <input
                type="date"
                className="form-control"
                value={endDate}
                min={startDate || undefined}
                onChange={handleEndDateChange}
                title={startDate ? `End date cannot be earlier than ${startDate}` : 'Select an end date'}
            />
          </div>

          {(startDate || endDate) && (
              <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  title="Clear date range filters"
              >
                Clear Dates
              </button>
          )}

          {reportType === 'REVENUE' && (
              <div className="filter-group">
                <label>Status:</label>
                <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="ALL">All Statuses</option>
                  <option value="PAID">Paid</option>
                  <option value="PARTIALLY_PAID">Partially Paid</option>
                  <option value="ISSUED">Issued</option>
                  <option value="REFUNDED">Refunded</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
          )}

          {reportType === 'TREATMENT' && (
              <>
                <div className="filter-group">
                  <label>Doctor:</label>
                  <select
                      className="form-select"
                      style={{ minWidth: '160px' }}
                      value={doctorId}
                      onChange={(e) => setDoctorId(e.target.value)}
                  >
                    <option value="">All Doctors</option>
                    {doctors.map((doc) => (
                        <option key={doc.id} value={doc.id}>{doc.fullName}</option>
                    ))}
                  </select>
                  {doctorsError && (
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-danger)', marginLeft: '6px' }}>
                        {doctorsError}
                      </span>
                  )}
                </div>
                <div className="filter-group">
                  <label>Wound Type:</label>
                  <select className="form-select" value={woundType} onChange={(e) => setWoundType(e.target.value)}>
                    <option value="ALL">All Wound Types</option>
                    <option value="Diabetic Foot Ulcer">Diabetic Foot Ulcer</option>
                    <option value="Venous Leg Ulcer">Venous Leg Ulcer</option>
                    <option value="Pressure Ulcer">Pressure Ulcer</option>
                    <option value="Surgical Wound">Surgical Wound</option>
                    <option value="Arterial Ulcer">Arterial Ulcer</option>
                  </select>
                </div>
              </>
          )}

          <button className="btn btn-secondary btn-sm" onClick={fetchReport} title="Refresh Report Data" style={{ marginLeft: 'auto' }}>
            Refresh
          </button>
        </div>

        {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-tertiary)' }}>
              Generating performance report...
            </div>
        ) : (
            <>
              {/* ================================================= */}
              {/* 1. PATIENT DEMOGRAPHICS REPORT */}
              {/* ================================================= */}
              {reportType === 'PATIENT' && patientData && (
                  <>
                    <div style={STAT_GRID}>
                      <CompactStat
                          title="Total Filtered Patients"
                          value={patientData.totalPatients}
                          subtext="Registered in selected range"
                          color="var(--color-primary)"
                      />
                      <CompactStat
                          title="Average Patient Age"
                          value={`${patientData.averageAge} yrs`}
                          subtext="Demographic profile"
                          color="var(--color-purple)"
                      />
                      <CompactStat
                          title="Male Patients"
                          value={patientData.genderDistribution?.Male || 0}
                          subtext="Demographics"
                          color="var(--color-info)"
                      />
                      <CompactStat
                          title="Female Patients"
                          value={patientData.genderDistribution?.Female || 0}
                          subtext="Demographics"
                          color="var(--color-success)"
                      />
                    </div>

                    {/* Breakdown Cards */}
                    <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
                      <div className="card">
                        <h3 style={{ marginBottom: '1rem' }}>Primary Wound Classifications</h3>
                        {(() => {
                          const woundTotal = Object.values(patientData.woundTypeDistribution || {}).reduce((a, b) => a + Number(b || 0), 0) || 1;
                          return Object.entries(patientData.woundTypeDistribution || {}).map(([type, count]) => (
                              <div key={type} style={{ marginBottom: '0.75rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)' }}>
                                  <span>{type}</span>
                                  <strong>{count} ({Math.round((count / woundTotal) * 100)}%)</strong>
                                </div>
                                <div className="progress-bar-container">
                                  <div
                                      className="progress-bar-fill"
                                      style={{ width: `${(count / woundTotal) * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                          ));
                        })()}
                      </div>

                      <div className="card">
                        <h3 style={{ marginBottom: '1rem' }}>Gender View</h3>
                        {Object.entries(patientData.genderDistribution || {}).map(([br, count]) => (
                            <div key={br} style={{ marginBottom: '0.75rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)' }}>
                                <span>{br}</span>
                                <strong>{plural(count, 'patient', 'patients')}</strong>
                              </div>
                              <div className="progress-bar-container">
                                <div
                                    className="progress-bar-fill"
                                    style={{ width: `${(count / (patientData.totalPatients || 1)) * 100}%` }}
                                ></div>
                              </div>
                            </div>
                        ))}
                      </div>
                    </div>

                    {/* Records Table */}
                    <div className="card" style={{ padding: 0 }}>
                      <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)' }}>
                        <h3 style={{ margin: 0 }}>Patient Population Directory ({patientData.records?.length || 0})</h3>
                      </div>
                      <div className="table-responsive">
                        <table className="data-table">
                          <thead>
                          <tr>
                            <th>ID</th>
                            <th>Full Name</th>
                            <th>Gender / Age</th>
                            <th>Primary Wound Type</th>
                            <th>Contact</th>
                            <th>Registration Date</th>
                          </tr>
                          </thead>
                          <tbody>
                          {patientData.records?.length === 0 ? (
                              <tr>
                                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-tertiary)' }}>
                                  No patient records match the filters.
                                </td>
                              </tr>
                          ) : (
                              patientData.records?.map((p) => (
                                  <tr key={p.id}>
                                    <td>
                                      <strong>{p.patientIdentifier}</strong>
                                    </td>
                                    <td style={{ fontWeight: 600 }}>{p.fullName}</td>
                                    <td>{p.gender}, {p.age} yrs</td>
                                    <td>
                                      <span className="badge badge-primary">{p.primaryWoundType}</span>
                                    </td>
                                    <td>
                                      <div>{p.contactNumber}</div>
                                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>{p.email}</div>
                                    </td>
                                    <td>{p.registeredDate}</td>
                                  </tr>
                              ))
                          )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
              )}

              {/* ================================================= */}
              {/* 2. REVENUE & FINANCIAL REPORT */}
              {/* ================================================= */}
              {reportType === 'REVENUE' && revenueData && (
                  <>
                    <div style={STAT_GRID}>
                      <CompactStat
                          title="Total Billed"
                          value={`Rs. ${revenueData.totalBilledAmount?.toLocaleString()}`}
                          subtext="Issued invoice value"
                          color="var(--color-primary)"
                      />
                      <CompactStat
                          title="Collected Revenue"
                          value={`Rs. ${revenueData.totalCollectedRevenue?.toLocaleString()}`}
                          subtext="Total settled amount"
                          color="var(--color-success)"
                      />
                      <CompactStat
                          title="Outstanding Balance"
                          value={`Rs. ${revenueData.totalOutstandingBalance?.toLocaleString()}`}
                          subtext="Pending payment"
                          color="var(--color-danger)"
                      />
                      <CompactStat
                          title="Collection Rate"
                          value={`${revenueData.collectionRatePercentage}%`}
                          subtext="Settlement efficiency"
                          color="var(--color-purple)"
                      />
                    </div>

                    {/* Breakdown Cards */}
                    <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
                      <div className="card">
                        <h3 style={{ marginBottom: '1rem' }}>Revenue by Treatment Type</h3>
                        {Object.entries(revenueData.revenueByTreatmentType || {}).map(([type, amount]) => (
                            <div key={type} style={{ marginBottom: '0.75rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)' }}>
                                <span>{type}</span>
                                <strong>Rs. {amount?.toLocaleString()}</strong>
                              </div>
                              <div className="progress-bar-container">
                                <div
                                    className="progress-bar-fill"
                                    style={{
                                      width: `${Math.min(100, (amount / (revenueData.totalCollectedRevenue || 1)) * 100)}%`,
                                    }}
                                ></div>
                              </div>
                            </div>
                        ))}
                      </div>

                      <div className="card">
                        <h3 style={{ marginBottom: '1rem' }}>Invoices by Status</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: 'var(--font-size-sm)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Fully Paid Invoices:</span>
                            <strong>{revenueData.paidInvoicesCount}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Partially Paid Invoices:</span>
                            <strong>{revenueData.partiallyPaidInvoicesCount}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Pending Unpaid Invoices:</span>
                            <strong>{revenueData.pendingInvoicesCount}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-danger)' }}>
                            <span>Refunded Invoices:</span>
                            <strong>{revenueData.refundedInvoicesCount}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-tertiary)' }}>
                            <span>Cancelled Invoices:</span>
                            <strong>{revenueData.cancelledInvoicesCount}</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Records Table */}
                    <div className="card" style={{ padding: 0 }}>
                      <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)' }}>
                        <h3 style={{ margin: 0 }}>Financial Invoices Directory ({revenueData.records?.length || 0})</h3>
                      </div>
                      <div className="table-responsive">
                        <table className="data-table">
                          <thead>
                          <tr>
                            <th>Invoice No</th>
                            <th>Patient</th>
                            <th>Treatment</th>
                            <th>Issue Date</th>
                            <th>Total</th>
                            <th>Paid</th>
                            <th>Balance</th>
                            <th>Status</th>
                          </tr>
                          </thead>
                          <tbody>
                          {revenueData.records?.length === 0 ? (
                              <tr>
                                <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-tertiary)' }}>
                                  No invoice records match the filters.
                                </td>
                              </tr>
                          ) : (
                              revenueData.records?.map((r) => (
                                  <tr key={r.invoiceId}>
                                    <td>
                                      <strong>{r.invoiceNumber}</strong>
                                    </td>
                                    <td>{r.patientName}</td>
                                    <td>{r.treatmentType}</td>
                                    <td>{r.issueDate}</td>
                                    <td style={{ fontWeight: 600 }}>Rs. {r.totalAmount?.toLocaleString()}</td>
                                    <td style={{ color: 'var(--color-success)' }}>Rs. {r.amountPaid?.toLocaleString()}</td>
                                    <td style={{ color: r.balanceDue > 0 ? 'var(--color-danger)' : 'var(--color-text-tertiary)' }}>
                                      Rs. {r.balanceDue?.toLocaleString()}
                                    </td>
                                    <td>
                                      <span className="badge badge-primary">{r.status}</span>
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

              {/* ================================================= */}
              {/* 3. TREATMENT & OUTCOMES REPORT  */}
              {/* ================================================= */}
              {reportType === 'TREATMENT' && treatmentData && (
                  <>
                    <div style={STAT_GRID}>
                      <CompactStat
                          title="Total Treatments"
                          value={treatmentData.totalTreatments}
                          subtext="Procedures conducted"
                          color="var(--color-primary)"
                      />
                      <CompactStat
                          title="Total Clinical Cost"
                          value={`Rs. ${treatmentData.totalTreatmentCost?.toLocaleString()}`}
                          subtext="Billed medical cost"
                          color="var(--color-success)"
                      />
                      <CompactStat
                          title="Average Duration"
                          value={`${treatmentData.averageDurationMinutes} min`}
                          subtext="Per procedure"
                          color="var(--color-purple)"
                      />
                      <CompactStat
                          title="Active Clinicians"
                          value={treatmentData.doctorPerformanceSummary?.length || 0}
                          subtext="Doctors assigned"
                          color="var(--color-info)"
                      />
                    </div>

                    {/* Outcome & Procedure Breakdown */}
                    <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
                      <div className="card">
                        <h3 style={{ marginBottom: '1rem' }}>Clinical Wound Outcomes</h3>
                        {Object.entries(treatmentData.outcomeDistribution || {}).map(([outcome, count]) => (
                            <div key={outcome} style={{ marginBottom: '0.75rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)' }}>
                                <span>{outcome}</span>
                                <strong>{plural(count, 'case', 'cases')} ({Math.round((count / (treatmentData.totalTreatments || 1)) * 100)}%)</strong>
                              </div>
                              <div className="progress-bar-container">
                                <div
                                    className="progress-bar-fill"
                                    style={{ width: `${(count / (treatmentData.totalTreatments || 1)) * 100}%` }}
                                ></div>
                              </div>
                            </div>
                        ))}
                      </div>

                      <div className="card">
                        <h3 style={{ marginBottom: '1rem' }}>Clinician Performance & Revenue Summary</h3>
                        <div className="table-responsive">
                          <table className="data-table">
                            <thead>
                            <tr>
                              <th>Doctor</th>
                              <th>Treatments</th>
                              <th>Hours Logged</th>
                              <th>Revenue</th>
                            </tr>
                            </thead>
                            <tbody>
                            {treatmentData.doctorPerformanceSummary?.map((doc) => (
                                <tr key={doc.doctorId}>
                                  <td>
                                    <strong>{doc.doctorName}</strong>
                                  </td>
                                  <td>{doc.treatmentsConducted}</td>
                                  <td>{doc.totalHoursLogged} hrs</td>
                                  <td style={{ fontWeight: 600, color: 'var(--color-success)' }}>
                                    Rs. {doc.revenueGenerated?.toLocaleString()}
                                  </td>
                                </tr>
                            ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    {/* Treatment Records Table */}
                    <div className="card" style={{ padding: 0 }}>
                      <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)' }}>
                        <h3 style={{ margin: 0 }}>Clinical Treatment Records ({treatmentData.records?.length || 0})</h3>
                      </div>
                      <div className="table-responsive">
                        <table className="data-table">
                          <thead>
                          <tr>
                            <th>Date</th>
                            <th>Patient</th>
                            <th>Doctor</th>
                            <th>Wound Type</th>
                            <th>Treatment Procedure</th>
                            <th>Duration</th>
                            <th>Outcome</th>
                            <th>Notes</th>
                          </tr>
                          </thead>
                          <tbody>
                          {treatmentData.records?.length === 0 ? (
                              <tr>
                                <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-tertiary)' }}>
                                  No treatment records match the filters.
                                </td>
                              </tr>
                          ) : (
                              treatmentData.records?.map((t) => (
                                  <tr key={t.treatmentId}>
                                    <td>{t.treatmentDate}</td>
                                    <td style={{ fontWeight: 600 }}>{t.patientName}</td>
                                    <td>{t.doctorName}</td>
                                    <td>
                                      <span className="badge badge-primary">{t.woundType}</span>
                                    </td>
                                    <td>{t.treatmentType}</td>
                                    <td>{t.durationMinutes} min</td>
                                    <td>
                                      <span className="badge badge-success">{t.outcomeStatus}</span>
                                    </td>
                                    <td style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', maxWidth: '200px' }}>
                                      {t.clinicalNotes}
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
            </>
        )}
      </div>
  );
}