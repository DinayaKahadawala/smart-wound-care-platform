export function getTabsForRole(role, patientId) {
    const base = `/${role}/patients/${patientId}`;

    if (role === 'receptionist') {
        return [
            { label: 'Personal Information', path: base },
            { label: 'Medical History', path: `${base}/medical-history` },
        ];
    }

    if (role === 'doctor') {
        return [
            { label: 'Personal Information', path: base },
            { label: 'Medical History', path: `${base}/medical-history` },
            { label: 'Consultation Records', path: `${base}/consultations` },
            { label: 'Historical Records', path: `${base}/historical-records` },
            { label: 'Consent', path: `${base}/consents` },
            { label: 'Follow-up', path: `${base}/follow-ups` },
            { label: 'Wound Care', path: `/patients/${patientId}` },
        ];
    }

    if (role === 'nurse') {
        return [
            { label: 'Personal Information', path: base },
            { label: 'Consent', path: `${base}/consents` },
            { label: 'Wound Care', path: `/patients/${patientId}` },
        ];
    }

    return [];
}