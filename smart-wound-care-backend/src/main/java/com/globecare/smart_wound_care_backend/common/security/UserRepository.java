package com.globecare.smart_wound_care_backend.common.security;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * Repository for accessing system user accounts.
 *
 * Spring Data JPA automatically provides standard
 * database operations such as save(), findById(), etc.
 */
public interface UserRepository
        extends JpaRepository<User, Long> {

    /**
     * Find a user using their username.
     *
     * This will later be used during login to check
     * whether the entered username exists.
     */
    Optional<User> findByUsername(String username);
}
