import Layout from '../../../common/components/Layout';
import ToastStack from '../../../common/components/ToastStack';
import useToasts from '../../../common/hooks/useToasts';
import BillingManagementPage from '../BillingManagementPage';

// Mounted under both /administrator/billing and /branchmanager/billing —
// SecurityConfig allows RECEPTIONIST, ADMINISTRATOR and BRANCH_MANAGER on
// /api/billing/**, so `role` is passed in so the sidebar matches whichever
// one is actually logged in.
function BillingManagementRoute({ role }) {
    const { toasts, showToast, dismissToast } = useToasts();

    return (
        <Layout pageTitle="Billing & Invoicing" role={role}>
            <BillingManagementPage onShowToast={showToast} />
            <ToastStack toasts={toasts} onDismiss={dismissToast} />
        </Layout>
    );
}

export default BillingManagementRoute;