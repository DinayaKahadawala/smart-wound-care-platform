const TYPE_STYLES = {
    success: { bg: 'var(--color-success-bg)', color: 'var(--color-success)' },
    warning: { bg: 'var(--color-warning-bg)', color: 'var(--color-warning)' },
    danger: { bg: 'var(--color-danger-bg)', color: 'var(--color-danger)' },
    info: { bg: 'var(--color-info-bg)', color: 'var(--color-info)' },
    purple: { bg: 'var(--color-purple-bg)', color: 'var(--color-purple)' },
};

function Badge({ text, type = 'info' }) {
    const style = TYPE_STYLES[type] || TYPE_STYLES.info;
    return (
        <span
            style={{
                display: 'inline-block',
                padding: '3px 10px',
                borderRadius: 'var(--radius-full)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 600,
                backgroundColor: style.bg,
                color: style.color,
            }}
        >
      {text}
    </span>
    );
}

export default Badge;