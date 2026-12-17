import Layout from '../../../common/components/Layout';
import ToastStack from '../../../common/components/ToastStack';
import useToasts from '../../../common/hooks/useToasts';
import AnalyticsDashboardPage from '../AnalyticsDashboardPage';

// Mounted under both /administrator/analytics and /branchmanager/analytics —
// SecurityConfig allows BRANCH_MANAGER and ADMINISTRATOR on /api/analytics/**.
function AnalyticsDashboardRoute({ role }) {
    const { toasts, showToast, dismissToast } = useToasts();

    return (
        <Layout pageTitle="Analytics Dashboard" role={role}>
            <AnalyticsDashboardPage onShowToast={showToast} />
            <ToastStack toasts={toasts} onDismiss={dismissToast} />
        </Layout>
    );
}

export default AnalyticsDashboardRoute;