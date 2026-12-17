import Sidebar from './Sidebar';
import Topbar from './Topbar';

function Layout({ children, pageTitle, role }) {
    return (
        <div className="layout">
            <Sidebar role={role} />
            <div className="main-content">
                <Topbar title={pageTitle} role={role} />
                <div className="page-content">{children}</div>
            </div>
        </div>
    );
}

export default Layout;