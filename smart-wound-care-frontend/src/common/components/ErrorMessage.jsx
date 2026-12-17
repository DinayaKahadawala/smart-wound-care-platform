function ErrorMessage({ message }) {
    if (!message) return null;
    return (
        <div style={{ color: 'var(--color-danger)', padding: '8px', fontSize: '14px' }}>
            {message}
        </div>
    );
}

export default ErrorMessage;