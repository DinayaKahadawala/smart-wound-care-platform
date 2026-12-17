import Layout from '../../../common/components/Layout';
import ToastStack from '../../../common/components/ToastStack';
import useToasts from '../../../common/hooks/useToasts';
import StaffManagementPage from '../StaffManagementPage';

// Staff Management is Administrator-only: SecurityConfig maps
// /api/staff/** to hasRole("ADMINISTRATOR") only, and StaffManagementPage
// itself also gates on hasRole(['ADMIN', 'ADMINISTRATOR']) — so this route
// is only ever mounted under /administrator, not /branchmanager.
function StaffManagementRoute() {
    const { toasts, showToast, dismissToast } = useToasts();

    return (
        <Layout pageTitle="Staff Management" role="administrator">
            <StaffManagementPage onShowToast={showToast} />
            <ToastStack toasts={toasts} onDismiss={dismissToast} />
        </Layout>
    );
}

export default StaffManagementRoute;