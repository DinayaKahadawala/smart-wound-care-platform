package com.globecare.smart_wound_care_backend.common.profile;

import com.globecare.smart_wound_care_backend.admin.entity.Staff;
import com.globecare.smart_wound_care_backend.admin.repository.StaffRepository;
import com.globecare.smart_wound_care_backend.common.security.User;
import com.globecare.smart_wound_care_backend.common.security.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Self-service profile operations for the CURRENTLY LOGGED-IN staff member
 * (identified from the JWT via Spring Security's Authentication, not a
 * path {id} — every authenticated role can hit /api/profile/me, unlike
 * /api/staff/** which is Administrator-only staff *management*).
 */
@Service
public class ProfileService {

    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public ProfileService(StaffRepository staffRepository,
                          UserRepository userRepository,
                          PasswordEncoder passwordEncoder) {
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public ProfileDto.ProfileResponse getMyProfile(String username) {
        Staff staff = findStaffOrThrow(username);
        return toResponse(staff);
    }

    @Transactional
    public ProfileDto.ProfileResponse updateMyProfile(String username, ProfileDto.ProfileUpdateRequest request) {
        Staff staff = findStaffOrThrow(username);

        if (request.getFullName() != null && !request.getFullName().trim().isEmpty()) {
            staff.setFullName(request.getFullName().trim());
        }
        if (request.getPhone() != null) {
            staff.setPhone(request.getPhone().trim());
        }
        if (request.getAge() != null) {
            staff.setAge(request.getAge());
        }
        // Username, email and role are intentionally NOT editable here:
        // email/username are login identifiers validated for uniqueness by
        // Staff Management, and role changes are an admin-only privilege
        // escalation concern — both stay on the Administrator's Staff
        // Management page, not on the user's own profile.

        Staff saved = staffRepository.save(staff);
        return toResponse(saved);
    }

    @Transactional
    public void changeMyPassword(String username, ProfileDto.ChangePasswordRequest request) {
        Staff staff = findStaffOrThrow(username);

        if (staff.getPassword() == null || !passwordEncoder.matches(request.getCurrentPassword(), staff.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }

        String newPassword = request.getNewPassword() == null ? "" : request.getNewPassword().trim();
        if (newPassword.length() < 6) {
            throw new IllegalArgumentException("New password must be at least 6 characters long.");
        }

        String encoded = passwordEncoder.encode(newPassword);
        staff.setPassword(encoded);
        staffRepository.save(staff);

        // Keep the shared `users` login table in sync — StaffService.createStaff()
        // writes the same password into both tables at creation time, so a
        // password change has to mirror that here too.
        userRepository.findByUsername(username).ifPresent(user -> {
            user.setPassword(encoded);
            userRepository.save(user);
        });
    }

    private Staff findStaffOrThrow(String username) {
        return staffRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("No staff profile found for the logged-in user."));
    }

    private ProfileDto.ProfileResponse toResponse(Staff staff) {
        ProfileDto.ProfileResponse dto = new ProfileDto.ProfileResponse();
        dto.setId(staff.getId());
        dto.setUsername(staff.getUsername());
        dto.setFullName(staff.getFullName());
        dto.setEmail(staff.getEmail());
        dto.setPhone(staff.getPhone());
        dto.setAge(staff.getAge());
        dto.setRole(staff.getRole() != null ? staff.getRole().name() : null);
        return dto;
    }
}