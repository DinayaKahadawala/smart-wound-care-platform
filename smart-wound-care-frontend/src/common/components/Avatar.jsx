const COLORS = ['#1E4DB7', '#2E9E5B', '#DD8B20', '#E5484D', '#7C3AED', '#0EA5E9'];

function getColor(name) {
    if (!name) return COLORS[0];
    return COLORS[name.charCodeAt(0) % COLORS.length];
}

function getInitials(name) {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function Avatar({ name, size = 36 }) {
    return (
        <div
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                backgroundColor: getColor(name),
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: size * 0.38,
                fontWeight: 600,
                flexShrink: 0,
            }}
        >
            {getInitials(name)}
        </div>
    );
}

export default Avatar;