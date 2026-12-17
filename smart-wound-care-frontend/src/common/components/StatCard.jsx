const COLOR_MAP = {
    primary: 'var(--color-primary)',
    success: 'var(--color-success)',
    danger: 'var(--color-danger)',
    warning: 'var(--color-warning)',
    info: 'var(--color-info)',
    accent: 'var(--color-purple)',
    neutral: 'var(--color-text-secondary)',
};

// Extended to also support the Epic 4 admin pages' richer card shape
// (title/subtext/color/icon) while staying backward compatible with the
// original {label, value} usage elsewhere in the app.
function StatCard({ label, title, value, subtext, color, icon }) {
    const heading = title || label;
    const accent = COLOR_MAP[color] || COLOR_MAP.primary;

    return (
        <div className="stat-card" style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            {icon && (
                <div
                    style={{
                        color: accent,
                        background: 'var(--color-bg)',
                        borderRadius: 'var(--radius-md)',
                        width: '40px',
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                    }}
                >
                    {icon}
                </div>
            )}
            <div style={{ minWidth: 0 }}>
                <div className="stat-value">{value}</div>
                {heading && <div className="stat-label">{heading}</div>}
                {subtext && (
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>
                        {subtext}
                    </div>
                )}
            </div>
        </div>
    );
}

export default StatCard;