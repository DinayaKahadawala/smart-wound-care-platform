import { useCallback, useRef, useState } from 'react';

// Small toast queue for the Epic 4 admin pages, which all call an
// `onShowToast({ type, title, message })` prop that didn't exist anywhere
// in the project yet. Pair with <ToastStack /> in common/components.
export function useToasts() {
    const [toasts, setToasts] = useState([]);
    const idRef = useRef(0);

    const dismissToast = useCallback((id) => {
        setToasts((current) => current.filter((t) => t.id !== id));
    }, []);

    const showToast = useCallback(({ type = 'info', title, message }) => {
        const id = ++idRef.current;
        setToasts((current) => [...current, { id, type, title, message }]);
        setTimeout(() => dismissToast(id), 5000);
    }, [dismissToast]);

    return { toasts, showToast, dismissToast };
}

export default useToasts;