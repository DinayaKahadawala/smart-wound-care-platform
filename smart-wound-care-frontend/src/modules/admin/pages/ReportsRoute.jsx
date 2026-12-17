import Layout from '../../../common/components/Layout';
import ToastStack from '../../../common/components/ToastStack';
import useToasts from '../../../common/hooks/useToasts';
import ReportsPage from '../ReportsPage';

// Mounted under both /administrator/reports and /branchmanager/reports —
// SecurityConfig allows BRANCH_MANAGER and ADMINISTRATOR on /api/analytics/**.
function ReportsRoute({ role }) {
    const { toasts, showToast, dismissToast } = useToasts();

    return (
        <Layout pageTitle="Reports" role={role}>
            <ReportsPage onShowToast={showToast} />
            <ToastStack toasts={toasts} onDismiss={dismissToast} />
        </Layout>
    );
}

export default ReportsRoute;