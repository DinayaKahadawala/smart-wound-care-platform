package com.globecare.smart_wound_care_backend.common.profile;

import jakarta.validation.constraints.NotBlank;

/**
 * Self-service "my profile" DTOs — for a logged-in staff member viewing and
 * updating their OWN account. Distinct from admin/dto/StaffDto.java, which
 * is the Administrator-only "manage anyone's staff record" surface.
 */
public class ProfileDto {

    public static class ProfileResponse {
        private Long id;
        private String username;
        private String fullName;
        private String email;
        private String phone;
        private Integer age;
        private String role;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public Integer getAge() { return age; }
        public void setAge(Integer age) { this.age = age; }
        public String getRole() { return role; }
        public void setRole(String role) { this.role = role; }
    }

    public static class ProfileUpdateRequest {
        private String fullName;
        private String phone;
        private Integer age;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public Integer getAge() { return age; }
        public void setAge(Integer age) { this.age = age; }
    }

    public static class ChangePasswordRequest {
        @NotBlank(message = "Current password is required")
        private String currentPassword;

        @NotBlank(message = "New password is required")
        private String newPassword;

        public String getCurrentPassword() { return currentPassword; }
        public void setCurrentPassword(String currentPassword) { this.currentPassword = currentPassword; }
        public String getNewPassword() { return newPassword; }
        public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
    }
}