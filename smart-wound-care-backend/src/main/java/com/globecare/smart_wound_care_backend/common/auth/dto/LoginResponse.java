package com.globecare.smart_wound_care_backend.common.auth.dto;

/**
 * Response returned after a successful login.
 */
public class LoginResponse {

    private String token;
    private String username;
    private String role;
    private String staffId;

    public LoginResponse() {
    }

    public LoginResponse(
            String token,
            String username,
            String role,
            String staffId
    ) {
        this.token = token;
        this.username = username;
        this.role = role;
        this.staffId = staffId;
    }

    public String getToken() {
        return token;
    }

    public void setToken(
            String token
    ) {
        this.token = token;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(
            String username
    ) {
        this.username = username;
    }

    public String getRole() {
        return role;
    }

    public void setRole(
            String role
    ) {
        this.role = role;
    }

    public String getStaffId() {
        return staffId;
    }

    public void setStaffId(
            String staffId
    ) {
        this.staffId = staffId;
    }
}
