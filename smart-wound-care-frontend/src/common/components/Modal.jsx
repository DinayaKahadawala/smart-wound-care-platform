// Generic modal dialog, built on the .modal-overlay class already defined
// in common/styles/base.css. Matches the {isOpen, onClose, title, footer,
// children, size} shape the Epic 4 admin pages call it with.
//
// `size` used to be accepted but silently ignored — every modal, including
// ones passing size="lg" for a wide multi-column invoice form, rendered at
// a fixed 420px. That's what was cramming the "Generate Patient Invoice"
// form into a column too narrow for its own fields, forcing a horizontal
// scrollbar inside a vertical scrollbar. It's sized properly now, and the
// header/footer are pinned so the title and the primary action button
// don't scroll out of view on a long form — only the middle content
// scrolls.

const SIZE_MAX_WIDTH = {
    sm: 420,
    md: 560,
    lg: 900,
    xl: 1100,
};

function Modal({ isOpen, onClose, title, footer, children, size = 'md' }) {
    if (!isOpen) return null;

    const maxWidth = SIZE_MAX_WIDTH[size] || SIZE_MAX_WIDTH.md;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div
                className="modal-box"
                style={{
                    width: `${maxWidth}px`,
                    maxWidth: '94vw',
                    maxHeight: '90vh',
                    padding: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header — stays put while the body scrolls */}
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '18px 24px',
                        borderBottom: '1px solid var(--color-border)',
                        flexShrink: 0,
                    }}
                >
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{title}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        style={{
                            background: 'none',
                            border: 'none',
                            fontSize: '22px',
                            lineHeight: 1,
                            cursor: 'pointer',
                            color: 'var(--color-text-secondary)',
                            padding: '4px 8px',
                            borderRadius: '6px',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-bg, #f1f5f9)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                    >
                        &times;
                    </button>
                </div>

                {/* Body — the only part that scrolls */}
                <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
                    {children}
                </div>

                {/* Footer — stays put too, so the primary action is always reachable */}
                {footer && (
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            gap: '10px',
                            padding: '16px 24px',
                            borderTop: '1px solid var(--color-border)',
                            flexShrink: 0,
                            background: 'var(--color-surface)',
                        }}
                    >
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Modal;