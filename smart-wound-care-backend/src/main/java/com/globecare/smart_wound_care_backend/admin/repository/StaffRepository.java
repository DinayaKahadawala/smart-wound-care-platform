package com.globecare.smart_wound_care_backend.admin.repository;

import com.globecare.smart_wound_care_backend.admin.entity.Role;
import com.globecare.smart_wound_care_backend.admin.entity.Staff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA Repository for Staff entities.
 *
 * User Stories:
 * - AAM-01: Find staff by username for login
 * - AAM-02: Manage staff accounts
 * - AAM-05: Query active/inactive staff
 */
@Repository
public interface StaffRepository extends JpaRepository<Staff, Long> {

    Optional<Staff> findByUsername(String username);

    Optional<Staff> findByAuthUserId(String authUserId);

    boolean existsByAuthUserId(String authUserId);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    List<Staff> findByRole(Role role);

    List<Staff> findByActive(boolean active);

    long countByActive(boolean active);

    Optional<Staff> findByEmail(String email);

    List<Staff> findByRoleAndActive(Role role, boolean active);
}
