package com.globecare.smart_wound_care_backend.common.security;

import com.globecare.smart_wound_care_backend.clinical.entity.Wound;
import com.globecare.smart_wound_care_backend.clinical.repository.WoundRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Centralizes the "is this caller allowed to touch this patient's data"
 * check used by @PreAuthorize across the patient-facing controllers.
 *
 * Any authenticated STAFF token (see JwtService#generateToken(User)) is
 * always allowed through unchanged — this app does not do fine-grained
 * role-based access control *within* the patient module for staff (every
 * staff role has always had full access to it), and that isn't changing
 * here. This class only closes the gap that let anyone with no token at
 * all, or a patient token belonging to someone else, read or write a
 * patient's records.
 *
 * A PATIENT token (see JwtService#generatePatientToken) is only allowed
 * to touch records belonging to its own patientId, which is exactly what
 * the token's subject / authentication name is set to at login.
 */
@Component
public class PatientAccessGuard {

    private final WoundRepository woundRepository;

    public PatientAccessGuard(WoundRepository woundRepository) {
        this.woundRepository = woundRepository;
    }

    private boolean isPatientToken(Authentication authentication) {
        if (authentication == null) {
            return false;
        }
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            if ("ROLE_PATIENT".equals(authority.getAuthority())) {
                return true;
            }
        }
        return false;
    }

    /**
     * True when the caller is staff (any role), or is a patient whose own
     * token subject matches the requested patientId.
     */
    public boolean isSelf(Authentication authentication, String patientId) {
        if (!isPatientToken(authentication)) {
            return true;
        }
        return authentication.getName() != null
                && authentication.getName().equals(patientId);
    }

    /**
     * True when the caller is staff (any role), or is a patient whose own
     * patientId owns the wound case identified by woundCaseId.
     */
    public boolean ownsWoundCase(Authentication authentication, Long woundCaseId) {
        if (!isPatientToken(authentication)) {
            return true;
        }
        if (woundCaseId == null) {
            return false;
        }
        Optional<Wound> wound = woundRepository.findById(woundCaseId);
        return wound.isPresent()
                && wound.get().getPatientId() != null
                && wound.get().getPatientId().equals(authentication.getName());
    }
}