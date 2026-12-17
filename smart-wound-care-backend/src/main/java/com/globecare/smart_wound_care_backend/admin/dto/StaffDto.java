package com.globecare.smart_wound_care_backend.admin.dto;

import com.globecare.smart_wound_care_backend.admin.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTOs for Staff Account Management.
 *
 * User Stories:
 * - AAM-02: Add & Update Staff accounts with assigned roles
 * - AAM-05: Deactivate Staff accounts
 */
public class StaffDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StaffCreateRequest {
        private String username;

        @NotBlank(message = "Password is required")
        @Size(min = 6, message = "Password must be at least 6 characters")
        private String password;

        private String confirmPassword;

        @NotBlank(message = "Full Name is required")
        @Pattern(regexp = "^[A-Za-z\\s'-]+$", message = "Full name can only contain letters")
        private String fullName;

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        private String email;

        @Pattern(regexp = "^([0-9]{10})?$", message = "Phone number must be exactly 10 digits")
        private String phone;

        @Min(value = 18, message = "Staff member must be at least 18 years old")
        @Max(value = 100, message = "Staff member age must be valid")
        private Integer age;

        @NotNull(message = "Role is required")
        private Role role;

        public StaffCreateRequest(String username, String password, String fullName, String email, String phone, Role role) {
            this.username = username;
            this.password = password;
            this.fullName = fullName;
            this.email = email;
            this.phone = phone;
            this.age = null;
            this.role = role;
        }

        public StaffCreateRequest(String username, String password, String fullName, String email, String phone, Integer age, Role role) {
            this.username = username;
            this.password = password;
            this.fullName = fullName;
            this.email = email;
            this.phone = phone;
            this.age = age;
            this.role = role;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StaffUpdateRequest {
        // Optional: blank/omitted means "leave the username unchanged".
        // AAM-02 explicitly allows an Administrator to correct a staff
        // member's login username after creation (Staff Management is the
        // only place this can happen — a staff member's own Profile page
        // is read-only on username, since it doubles as the login id).
        private String username;

        @NotBlank(message = "Full Name is required")
        @Pattern(regexp = "^[A-Za-z\\s'-]+$", message = "Full name can only contain letters")
        private String fullName;

        @Email(message = "Invalid email format")
        private String email;

        @Pattern(regexp = "^([0-9]{10})?$", message = "Phone number must be exactly 10 digits")
        private String phone;

        @Min(value = 18, message = "Staff member must be at least 18 years old")
        @Max(value = 100, message = "Staff member age must be valid")
        private Integer age;

        private Role role;

        private Boolean active;

        @Size(min = 6, message = "Password must be at least 6 characters if provided")
        private String password;

        public StaffUpdateRequest(String fullName, String email, String phone, Role role, Boolean active, String password) {
            this.fullName = fullName;
            this.email = email;
            this.phone = phone;
            this.age = null;
            this.role = role;
            this.active = active;
            this.password = password;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StaffResponseDto {
        private Long id;
        private String authUserId;
        private String username;
        private String fullName;
        private String email;
        private String phone;
        private Integer age;
        private Role role;
        private boolean active;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }
}