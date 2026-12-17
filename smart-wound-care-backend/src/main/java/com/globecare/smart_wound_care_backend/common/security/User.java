package com.globecare.smart_wound_care_backend.common.security;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    public enum Role {
        RECEPTIONIST,
        DOCTOR,
        NURSE,
        BRANCH_MANAGER,
        ADMINISTRATOR
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    private String staffId;

    @Column(nullable = false)
    private boolean active = true;

    public User() {}

    public User(String username, String password, Role role, String staffId) {
        this.username = username;
        this.password = password;
        this.role = role;
        this.staffId = staffId;
        this.active = true;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public String getStaffId() { return staffId; }
    public void setStaffId(String staffId) { this.staffId = staffId; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}