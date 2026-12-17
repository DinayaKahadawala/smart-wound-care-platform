import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ReceptionistDashboard from './modules/patient/pages/ReceptionistDashboard';
import DoctorDashboard from './modules/patient/pages/DoctorDashboard';
import NurseDashboard from './modules/patient/pages/NurseDashboard';
import BranchManagerDashboard from './modules/patient/pages/BranchManagerDashboard';
import AdministratorDashboard from './modules/patient/pages/AdministratorDashboard';
import RegisterPatient from './modules/patient/pages/RegisterPatient';
import SearchPatient from './modules/patient/pages/SearchPatient';
import PatientProfile from './modules/patient/pages/PatientProfile';
import MedicalHistory from './modules/patient/pages/MedicalHistory';
import HistoricalRecords from './modules/patient/pages/HistoricalRecords';
import ConsentManagement from './modules/patient/pages/ConsentManagement';
import FollowUpManagement from './modules/patient/pages/FollowUpManagement';
import FollowUpDetail from './modules/patient/pages/FollowUpDetail';
import GlobalFollowUps from './modules/patient/pages/GlobalFollowUps';
import ConsultationRecords from './modules/patient/pages/ConsultationRecords';
import MedicalRecordsList from './modules/patient/pages/MedicalRecordsList';
import ConsentFormsList from './modules/patient/pages/ConsentFormsList';
import PatientArchive from './modules/patient/pages/PatientArchive';
import AdminConsentManagement from './modules/patient/pages/AdminConsentManagement';
import PatientPortalLogin from './modules/patient/pages/PatientPortalLogin';
import PatientPortalHome from './modules/patient/pages/PatientPortalHome';
import Landing from './modules/landing/Landing';
import StaffLogin from './modules/auth/pages/StaffLogin';
import ProtectedRoute from './common/components/ProtectedRoute';
import { AuthProvider } from './common/context/AuthContext';
import VisitDashboard from './modules/visit/pages/VisitDashboard';
import DoctorAvailability from './modules/visit/pages/DoctorAvailability';
import AppointmentManagement from './modules/visit/pages/AppointmentManagement';
import PatientCheckIn from './modules/visit/pages/PatientCheckIn';
import WaitingQueue from './modules/visit/pages/WaitingQueue';
import DoctorQueue from './modules/visit/pages/DoctorQueue';

// Clinical (Epic: Wound Assessment)
import ClinicalDashboard from './modules/clinical/pages/Dashboard';
import PatientCases from './modules/clinical/pages/PatientCases';
import WoundCaseDetail from './modules/clinical/pages/WoundCaseDetail';
import AssessmentForm from './modules/clinical/pages/AssessmentForm';
import NurseCareForm from './modules/clinical/pages/NurseCareForm';
import AssessmentValidation from './modules/clinical/pages/AssessmentValidation';
import HealingProgress from './modules/clinical/pages/HealingProgress';
import PatientHistory from './modules/clinical/pages/PatientHistory';
import TreatmentNotes from './modules/clinical/pages/TreatmentNotes';
import WoundImageManagement from './modules/clinical/pages/WoundImageManagement';

// Admin (Epic 4: User Management / Billing / Analytics)
import StaffManagementRoute from './modules/admin/pages/StaffManagementRoute';
import BillingManagementRoute from './modules/admin/pages/BillingManagementRoute';
import ReportsRoute from './modules/admin/pages/ReportsRoute';
import AnalyticsDashboardRoute from './modules/admin/pages/AnalyticsDashboardRoute';
import ProfilePage from './common/pages/ProfilePage';

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/login" element={<StaffLogin />} />

                    {/* Receptionist */}
                    <Route path="/receptionist" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistDashboard /></ProtectedRoute>
                    } />
                    <Route path="/receptionist/patients/register" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><RegisterPatient role="receptionist" /></ProtectedRoute>
                    } />
                    <Route path="/receptionist/patients" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><SearchPatient role="receptionist" /></ProtectedRoute>
                    } />
                    <Route path="/receptionist/patients/:patientId" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><PatientProfile role="receptionist" /></ProtectedRoute>
                    } />
                    <Route path="/receptionist/patients/:patientId/medical-history" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><MedicalHistory role="receptionist" /></ProtectedRoute>
                    } />
                    <Route path="/receptionist/follow-ups" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><GlobalFollowUps role="receptionist" /></ProtectedRoute>
                    } />
                    <Route path="/receptionist/follow-ups/:followUpId" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><FollowUpDetail role="receptionist" /></ProtectedRoute>
                    } />

                    <Route path="/receptionist/doctor-availability" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><DoctorAvailability /></ProtectedRoute>
                    } />
                    <Route path="/receptionist/appointments" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><AppointmentManagement /></ProtectedRoute>
                    } />
                    <Route path="/receptionist/check-in" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><PatientCheckIn /></ProtectedRoute>
                    } />
                    <Route path="/receptionist/waiting-queue" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><WaitingQueue /></ProtectedRoute>
                    } />

                    <Route path="/receptionist/visit-dashboard" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><VisitDashboard /></ProtectedRoute>
                    } />
                    {/* Billing & Invoices — backend (SecurityConfig, /api/billing/**) has
                        always allowed RECEPTIONIST here (billing happens at the front desk,
                        same as branch manager/administrator), this route + the sidebar link
                        were just never wired up. */}
                    <Route path="/receptionist/billing" element={
                        <ProtectedRoute allowedRoles={['RECEPTIONIST']}><BillingManagementRoute role="receptionist" /></ProtectedRoute>
                    } />

                    {/* Doctor */}
                    <Route path="/doctor" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><DoctorDashboard /></ProtectedRoute>
                    } />
                    <Route path="/doctor/patients" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><SearchPatient role="doctor" /></ProtectedRoute>
                    } />
                    <Route path="/doctor/patients/:patientId" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><PatientProfile role="doctor" /></ProtectedRoute>
                    } />
                    <Route path="/doctor/patients/:patientId/medical-history" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><MedicalHistory role="doctor" /></ProtectedRoute>
                    } />
                    <Route path="/doctor/patients/:patientId/historical-records" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><HistoricalRecords role="doctor" /></ProtectedRoute>
                    } />
                    <Route path="/doctor/patients/:patientId/follow-ups" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><FollowUpManagement role="doctor" /></ProtectedRoute>
                    } />
                    <Route path="/doctor/patients/:patientId/consultations" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><ConsultationRecords role="doctor" /></ProtectedRoute>
                    } />
                    <Route path="/doctor/patients/:patientId/consents" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><ConsentManagement role="doctor" /></ProtectedRoute>
                    } />
                    <Route path="/doctor/medical-records" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><MedicalRecordsList role="doctor" /></ProtectedRoute>
                    } />
                    <Route path="/doctor/follow-ups" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><GlobalFollowUps role="doctor" /></ProtectedRoute>
                    } />

                    <Route path="/doctor/queue" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><DoctorQueue /></ProtectedRoute>
                    } />

                    {/* Nurse */}
                    <Route path="/nurse" element={
                        <ProtectedRoute allowedRoles={['NURSE']}><NurseDashboard /></ProtectedRoute>
                    } />
                    <Route path="/nurse/patients" element={
                        <ProtectedRoute allowedRoles={['NURSE']}><SearchPatient role="nurse" /></ProtectedRoute>
                    } />
                    <Route path="/nurse/patients/:patientId" element={
                        <ProtectedRoute allowedRoles={['NURSE']}><PatientProfile role="nurse" /></ProtectedRoute>
                    } />
                    <Route path="/nurse/patients/:patientId/consents" element={
                        <ProtectedRoute allowedRoles={['NURSE']}><ConsentManagement role="nurse" /></ProtectedRoute>
                    } />
                    <Route path="/nurse/consent-forms" element={
                        <ProtectedRoute allowedRoles={['NURSE']}><ConsentFormsList role="nurse" /></ProtectedRoute>
                    } />

                    {/* Branch Manager — monitoring, reporting & approvals */}
                    <Route path="/branchmanager" element={
                        <ProtectedRoute allowedRoles={['BRANCH_MANAGER']}><BranchManagerDashboard /></ProtectedRoute>
                    } />
                    <Route path="/branchmanager/patients" element={
                        <ProtectedRoute allowedRoles={['BRANCH_MANAGER']}><PatientArchive role="branchmanager" /></ProtectedRoute>
                    } />
                    <Route path="/branchmanager/billing" element={
                        <ProtectedRoute allowedRoles={['BRANCH_MANAGER']}><BillingManagementRoute role="branchmanager" /></ProtectedRoute>
                    } />
                    <Route path="/branchmanager/reports" element={
                        <ProtectedRoute allowedRoles={['BRANCH_MANAGER']}><ReportsRoute role="branchmanager" /></ProtectedRoute>
                    } />
                    <Route path="/branchmanager/analytics" element={
                        <ProtectedRoute allowedRoles={['BRANCH_MANAGER']}><AnalyticsDashboardRoute role="branchmanager" /></ProtectedRoute>
                    } />

                    {/* Administrator — user management, billing, analytics (Epic 4) */}
                    <Route path="/administrator" element={
                        <ProtectedRoute allowedRoles={['ADMINISTRATOR']}><AdministratorDashboard /></ProtectedRoute>
                    } />
                    <Route path="/administrator/staff" element={
                        <ProtectedRoute allowedRoles={['ADMINISTRATOR']}><StaffManagementRoute /></ProtectedRoute>
                    } />
                    <Route path="/administrator/billing" element={
                        <ProtectedRoute allowedRoles={['ADMINISTRATOR']}><BillingManagementRoute role="administrator" /></ProtectedRoute>
                    } />
                    <Route path="/administrator/reports" element={
                        <ProtectedRoute allowedRoles={['ADMINISTRATOR']}><ReportsRoute role="administrator" /></ProtectedRoute>
                    } />
                    <Route path="/administrator/analytics" element={
                        <ProtectedRoute allowedRoles={['ADMINISTRATOR']}><AnalyticsDashboardRoute role="administrator" /></ProtectedRoute>
                    } />
                    <Route path="/administrator/consents" element={
                        <ProtectedRoute allowedRoles={['ADMINISTRATOR']}><AdminConsentManagement role="administrator" /></ProtectedRoute>
                    } />

                    {/* Clinical (Wound Assessment) — shared between Doctor and Nurse */}
                    <Route path="/clinical" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><ClinicalDashboard /></ProtectedRoute>
                    } />
                    <Route path="/patients/:id" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><PatientCases /></ProtectedRoute>
                    } />
                    <Route path="/patients" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><PatientCases /></ProtectedRoute>
                    } />
                    {/* Wound Case Detail — the "Clinical Management" section that used to be
                        stacked inline on the Wound Case Management page, now its own page
                        opened via the "View" button in that page's table/cards. */}
                    <Route path="/wound-cases/:caseId" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><WoundCaseDetail /></ProtectedRoute>
                    } />
                    <Route path="/assessment/new" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><AssessmentForm /></ProtectedRoute>
                    } />
                    {/* Stage 2 (nurse performs the dressing) and Stage 3 (doctor
                        validates) of the wound-care workflow — see WoundCaseDetail's
                        assessment list for the entry points into these. */}
                    <Route path="/assessment/:id/nurse-care" element={
                        <ProtectedRoute allowedRoles={['NURSE']}><NurseCareForm /></ProtectedRoute>
                    } />
                    <Route path="/assessment/:id/validate" element={
                        <ProtectedRoute allowedRoles={['DOCTOR']}><AssessmentValidation /></ProtectedRoute>
                    } />
                    <Route path="/progress/:id" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><HealingProgress /></ProtectedRoute>
                    } />
                    <Route path="/history" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><PatientHistory /></ProtectedRoute>
                    } />
                    <Route path="/history/:patientId" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><PatientHistory /></ProtectedRoute>
                    } />
                    <Route path="/treatments" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><TreatmentNotes /></ProtectedRoute>
                    } />
                    <Route path="/treatments/:caseId" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><TreatmentNotes /></ProtectedRoute>
                    } />
                    <Route path="/images" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><WoundImageManagement /></ProtectedRoute>
                    } />
                    <Route path="/images/:caseId" element={
                        <ProtectedRoute allowedRoles={['DOCTOR', 'NURSE']}><WoundImageManagement /></ProtectedRoute>
                    } />

                    {/* My Profile — shared across every staff role, no allowedRoles restriction */}
                    <Route path="/profile" element={
                        <ProtectedRoute><ProfilePage /></ProtectedRoute>
                    } />

                    {/* Patient Portal */}
                    <Route path="/patient" element={<PatientPortalLogin />} />
                    <Route path="/patient/:patientId" element={<PatientPortalHome />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;