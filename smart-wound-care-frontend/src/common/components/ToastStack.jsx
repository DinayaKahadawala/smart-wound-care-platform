const COLORS = {
    success: { bg: 'var(--color-success-bg)', text: 'var(--color-success)' },
    error: { bg: 'var(--color-danger-bg)', text: 'var(--color-danger)' },
    warning: { bg: 'var(--color-warning-bg)', text: 'var(--color-warning)' },
    info: { bg: 'var(--color-info-bg)', text: 'var(--color-info)' },
};

function ToastStack({ toasts, onDismiss }) {
    if (!toasts || toasts.length === 0) return null;

    return (
        <div style={{ position: 'fixed', top: '16px', right: '16px', zIndex: 200, display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '360px' }}>
            {toasts.map((t) => {
                const palette = COLORS[t.type] || COLORS.info;
                return (
                    <div
                        key={t.id}
                        className="card"
                        style={{
                            padding: '12px 14px',
                            backgroundColor: palette.bg,
                            border: 'none',
                            boxShadow: 'var(--shadow-md)',
                            cursor: 'pointer',
                        }}
                        onClick={() => onDismiss?.(t.id)}
                    >
                        {t.title && <div style={{ fontWeight: 600, color: palette.text, fontSize: '13px' }}>{t.title}</div>}
                        {t.message && <div style={{ fontSize: '13px', color: 'var(--color-text-primary)', marginTop: '2px' }}>{t.message}</div>}
                    </div>
                );
            })}
        </div>
    );
}

export default ToastStack;