import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

// Minimal auth context for the Epic 4 admin pages (StaffManagementPage,
// BillingManagementPage, etc.). The rest of the app authenticates purely via
// localStorage + ProtectedRoute (see common/components/ProtectedRoute.jsx)
// and has no React context for it — this does NOT replace that, it just
// exposes the same already-stored login info (set by StaffLogin.jsx) as a
// `useAuth()` hook, because the admin pages were written expecting one.
//
// `staffId` is stored at login as the created Staff row's numeric id
// (StaffService.createStaff() sets User.staffId = String(savedStaff.getId())),
// so `user.id` here lines up with `staff.id` used by StaffManagementPage's
// self-deactivate / self-delete checks.
//
// IMPORTANT: `user` is re-read from localStorage on every route change
// (via useLocation), not cached once at first mount. StaffLogin.jsx logs in
// by writing localStorage directly, then does a client-side `navigate()` —
// it does NOT remount AuthProvider. If `user` were computed once on mount
// (e.g. with a plain useMemo(fn, [])), it would freeze at whatever was in
// localStorage BEFORE login (usually nothing), and every admin page would
// wrongly show "Access Denied" until a hard page refresh. Watching the
// route path is what makes it pick up the fresh token/role right after the
// post-login redirect.

const AuthContext = createContext({
    user: null,
    hasRole: () => false,
});

function readUserFromStorage() {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const staffId = localStorage.getItem('staffId');
    return {
        id: staffId ? Number(staffId) : null,
        username: localStorage.getItem('username') || null,
        role: localStorage.getItem('role') || null,
        // email/fullName aren't stored at login (the real /auth/login
        // response doesn't include them) — self-checks that rely on
        // username or id still work correctly without these.
        email: null,
        fullName: null,
    };
}

export function AuthProvider({ children }) {
    const location = useLocation();
    const [user, setUser] = useState(readUserFromStorage);

    // Re-sync on every navigation (covers the post-login redirect and
    // logout) and once more right after mount, in case something else
    // writes to localStorage before the first route change fires.
    useEffect(() => {
        setUser(readUserFromStorage());
    }, [location.pathname]);

    const hasRole = (roles) => {
        if (!user?.role) return false;
        if (!roles) return true;
        const list = Array.isArray(roles) ? roles : [roles];
        return list.includes(user.role);
    };

    return (
        <AuthContext.Provider value={{ user, hasRole }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}

export default AuthContext;