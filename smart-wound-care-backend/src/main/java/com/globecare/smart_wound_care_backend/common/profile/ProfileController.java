package com.globecare.smart_wound_care_backend.common.profile;

import com.globecare.smart_wound_care_backend.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * "My Profile" — self-service view/edit + password change for the currently
 * logged-in staff member, available to EVERY role (Receptionist, Doctor,
 * Nurse, Branch Manager, Administrator). Not gated in SecurityConfig by a
 * role-specific matcher, so it falls under .anyRequest().authenticated():
 * any valid JWT can reach it, but only for their OWN record (identified by
 * Authentication.getName(), never a path {id}).
 */
@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<ProfileDto.ProfileResponse>> getMyProfile(Authentication authentication) {
        ProfileDto.ProfileResponse profile = profileService.getMyProfile(authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Profile retrieved", profile));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<ProfileDto.ProfileResponse>> updateMyProfile(
            Authentication authentication,
            @RequestBody ProfileDto.ProfileUpdateRequest request
    ) {
        ProfileDto.ProfileResponse updated = profileService.updateMyProfile(authentication.getName(), request);
        return ResponseEntity.ok(ApiResponse.success("Profile updated successfully", updated));
    }

    @PatchMapping("/me/password")
    public ResponseEntity<ApiResponse<Void>> changeMyPassword(
            Authentication authentication,
            @Valid @RequestBody ProfileDto.ChangePasswordRequest request
    ) {
        profileService.changeMyPassword(authentication.getName(), request);
        return ResponseEntity.ok(ApiResponse.success("Password changed successfully", null));
    }
}