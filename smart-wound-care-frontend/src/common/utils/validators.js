export const isValidNameInput = (value) => {
    return /^[A-Za-z\s'-]*$/.test(value);
};

export const isValidPhoneInput = (value) => {
    return /^[0-9]*$/.test(value);
};

// NIC format = 12 digits, old format = 9 digits followed by V (or X).
// While typing we accept up to 12 digits, or exactly 9 digits plus one trailing V/X.
export const isValidNicInput = (value) => {
    return /^[0-9]{0,12}$/.test(value) || /^[0-9]{9}[VvXx]$/.test(value);
};

export const isValidNicComplete = (value) => {
    return /^([0-9]{12}|[0-9]{9}[VvXx])$/.test(value);
};

export const isValidPhoneComplete = (value) => {
    return /^[0-9]{10}$/.test(value);
};