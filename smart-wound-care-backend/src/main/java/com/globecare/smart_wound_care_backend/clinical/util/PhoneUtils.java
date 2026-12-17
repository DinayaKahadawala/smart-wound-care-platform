package com.globecare.smart_wound_care_backend.clinical.util;

public class PhoneUtils {
    public static String formatSriLankanPhoneNumber(String phone) {
        if (phone == null || phone.trim().isEmpty()) {
            return phone;
        }
        String cleaned = phone.replaceAll("[^0-9+]", "");
        if (cleaned.matches("^0\\d{9}$")) {
            cleaned = "+94" + cleaned.substring(1);
        } else if (cleaned.matches("^94\\d{9}$")) {
            cleaned = "+" + cleaned;
        }
        if (cleaned.matches("^\\+94\\d{9}$")) {
            return String.format("+94 %s %s %s",
                    cleaned.substring(3, 5),
                    cleaned.substring(5, 8),
                    cleaned.substring(8));
        }
        if (phone.contains("|")) {
            String[] parts = phone.split("\\|");
            String firstPart = parts[0].trim();
            String formattedFirst = formatSriLankanPhoneNumber(firstPart);
            if (!formattedFirst.equals(firstPart)) {
                return phone.replaceFirst(java.util.regex.Pattern.quote(firstPart), formattedFirst);
            }
        }
        return phone;
    }
}