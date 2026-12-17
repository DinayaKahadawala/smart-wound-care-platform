package com.globecare.smart_wound_care_backend.admin.entity;

/**
 * System Roles for Role-Based Access Control (RBAC).
 *
 * User Stories:
 * - AAM-01: Login & Access Control
 * - AAM-02: Role assignment by Administrator
 */
public enum Role {
    ADMIN,
    ADMINISTRATOR,
    BRANCH_MANAGER,
    RECEPTIONIST,
    DOCTOR,
    NURSE
}
