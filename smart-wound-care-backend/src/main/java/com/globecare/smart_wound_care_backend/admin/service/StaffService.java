package com.globecare.smart_wound_care_backend.admin.service;

import com.globecare.smart_wound_care_backend.admin.dto.StaffDto;
import com.globecare.smart_wound_care_backend.admin.entity.Role;
import com.globecare.smart_wound_care_backend.admin.entity.Staff;
import com.globecare.smart_wound_care_backend.admin.repository.StaffRepository;
import com.globecare.smart_wound_care_backend.common.exception.ResourceNotFoundException;
import com.globecare.smart_wound_care_backend.common.security.User;
import com.globecare.smart_wound_care_backend.common.security.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service handling Staff account management, role assignment, and account lifecycle.
 * Login credentials live in the shared `users` table (common.security.User) so every
 * staff member created here can immediately authenticate via the existing /api/auth/login.
 *
 * User Stories:
 * - AAM-02: Add & update staff accounts, assign roles
 * - AAM-05: Deactivate staff accounts (soft delete, preserving all clinical and financial history)
 */
@Service
public class StaffService {

    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public StaffService(
            StaffRepository staffRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Maps the admin module's Role enum onto the shared login system's User.Role enum.
     * Staff.Role has one extra value (ADMIN) with no equivalent — treated as ADMINISTRATOR.
     */
    private User.Role toUserRole(Role staffRole) {
        if (staffRole == Role.ADMIN) {
            return User.Role.ADMINISTRATOR;
        }
        return User.Role.valueOf(staffRole.name());
    }

    /**
     * AAM-02: Create a new staff account and a matching login (users table) account.
     */
    @Transactional
    public StaffDto.StaffResponseDto createStaff(StaffDto.StaffCreateRequest request) {
        if (request.getEmail() == null || request.getEmail().trim().isEmpty()) {
            throw new IllegalArgumentException("Email address is required for staff account creation.");
        }
        String email = request.getEmail().trim().toLowerCase();

        if (staffRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email '" + email + "' is already registered to another staff member.");
        }

        String username = (request.getUsername() != null && !request.getUsername().trim().isEmpty())
                ? request.getUsername().trim().toLowerCase()
                : email.split("@")[0];

        if (staffRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Username '" + username + "' is already taken.");
        }
        if (userRepository.findByUsername(username).isPresent()) {
            throw new IllegalArgumentException("Username '" + username + "' is already taken.");
        }

        if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            throw new IllegalArgumentException("Password is required for staff account creation.");
        }
        String rawPassword = request.getPassword().trim();
        String encodedPassword = passwordEncoder.encode(rawPassword);

        // 1. Persist the Staff profile (used for admin CRUD, billing/analytics linkage)
        Staff staff = Staff.builder()
                .username(username)
                .password(encodedPassword)
                .fullName(request.getFullName().trim())
                .email(email)
                .phone(request.getPhone() != null ? request.getPhone().trim() : null)
                .age(request.getAge())
                .role(request.getRole())
                .active(true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        Staff saved = staffRepository.save(staff);

        // 2. Create the matching login account in the shared `users` table
        User user = new User(
                username,
                encodedPassword,
                toUserRole(saved.getRole()),
                String.valueOf(saved.getId())
        );
        userRepository.save(user);

        return mapToDto(saved);
    }

    /**
     * AAM-02: Update existing staff member details and role, keeping the login
     * account (users table) in sync.
     */
    @Transactional
    public StaffDto.StaffResponseDto updateStaff(Long id, StaffDto.StaffUpdateRequest request) {
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff", "id", id));

        // Capture the CURRENT username before any change — it's what we use
        // below to find the matching row in the shared `users` login table.
        String oldUsername = staff.getUsername();

        if (request.getUsername() != null && !request.getUsername().trim().isEmpty()) {
            String newUsername = request.getUsername().trim().toLowerCase();
            if (!newUsername.equals(oldUsername)) {
                if (staffRepository.existsByUsername(newUsername)) {
                    throw new IllegalArgumentException("Username '" + newUsername + "' is already taken.");
                }
                if (userRepository.findByUsername(newUsername).isPresent()) {
                    throw new IllegalArgumentException("Username '" + newUsername + "' is already taken.");
                }
                staff.setUsername(newUsername);
            }
        }

        staff.setFullName(request.getFullName().trim());

        if (request.getEmail() != null) {
            String email = request.getEmail().trim().toLowerCase();
            if (!email.isEmpty()) {
                staffRepository.findByEmail(email).ifPresent(existing -> {
                    if (!existing.getId().equals(id)) {
                        throw new IllegalArgumentException("Email '" + email + "' is already registered to another staff member.");
                    }
                });
                staff.setEmail(email);
            }
        }

        if (request.getPhone() != null) staff.setPhone(request.getPhone().trim());
        if (request.getAge() != null) staff.setAge(request.getAge());
        if (request.getRole() != null) staff.setRole(request.getRole());
        if (request.getActive() != null) staff.setActive(request.getActive());
        if (request.getPassword() != null && !request.getPassword().trim().isEmpty()) {
            staff.setPassword(passwordEncoder.encode(request.getPassword().trim()));
        }
        staff.setUpdatedAt(LocalDateTime.now());

        Staff updated = staffRepository.save(staff);

        // Keep the login account (users table) in sync — looked up by the
        // OLD username, since that's still what the users row is keyed on
        // until we update it below.
        userRepository.findByUsername(oldUsername).ifPresent(user -> {
            if (!oldUsername.equals(updated.getUsername())) {
                user.setUsername(updated.getUsername());
            }
            user.setRole(toUserRole(updated.getRole()));
            user.setActive(updated.isActive());
            if (request.getPassword() != null && !request.getPassword().trim().isEmpty()) {
                user.setPassword(passwordEncoder.encode(request.getPassword().trim()));
            }
            userRepository.save(user);
        });

        return mapToDto(updated);
    }

    /**
     * AAM-05: Deactivate a staff account (soft delete / revoke login access).
     * Also disables the linked login account so the user is actually blocked from signing in.
     * Historical clinical, billing, and audit logs are preserved intact.
     */
    @Transactional
    public StaffDto.StaffResponseDto deactivateStaff(Long id) {
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff", "id", id));

        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getName() != null && auth.getName().equalsIgnoreCase(staff.getUsername())) {
            throw new IllegalArgumentException("Administrators cannot deactivate their own active account.");
        }

        staff.setActive(false);
        staff.setUpdatedAt(LocalDateTime.now());
        Staff saved = staffRepository.save(staff);

        userRepository.findByUsername(saved.getUsername()).ifPresent(user -> {
            user.setActive(false);
            userRepository.save(user);
        });

        return mapToDto(saved);
    }

    /**
     * Reactivate a staff account, re-enabling the linked login account.
     */
    @Transactional
    public StaffDto.StaffResponseDto activateStaff(Long id) {
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff", "id", id));

        staff.setActive(true);
        staff.setUpdatedAt(LocalDateTime.now());
        Staff saved = staffRepository.save(staff);

        userRepository.findByUsername(saved.getUsername()).ifPresent(user -> {
            user.setActive(true);
            userRepository.save(user);
        });

        return mapToDto(saved);
    }

    /**
     * Delete a staff account permanently, along with its linked login account.
     * Prevents deletion of the system administrator or self-deletion.
     */
    @Transactional
    public void deleteStaff(Long id) {
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff", "id", id));

        // Safeguard: Primary administrator account cannot be deleted
        if ("admin".equalsIgnoreCase(staff.getUsername()) || Long.valueOf(1L).equals(staff.getId())) {
            throw new IllegalArgumentException("System Administrator account (#1) cannot be deleted.");
        }

        // Safeguard: User cannot delete their own active account
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getName() != null && auth.getName().equalsIgnoreCase(staff.getUsername())) {
            throw new IllegalArgumentException("Administrators cannot delete their own active account.");
        }

        userRepository.findByUsername(staff.getUsername()).ifPresent(userRepository::delete);
        staffRepository.delete(staff);
    }

    /**
     * Retrieve all staff members.
     */
    @Transactional(readOnly = true)
    public List<StaffDto.StaffResponseDto> getAllStaff() {
        return staffRepository.findAll()
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    /**
     * Retrieve staff by ID.
     */
    @Transactional(readOnly = true)
    public StaffDto.StaffResponseDto getStaffById(Long id) {
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff", "id", id));
        return mapToDto(staff);
    }

    /**
     * Retrieve staff by Role.
     */
    @Transactional(readOnly = true)
    public List<StaffDto.StaffResponseDto> getStaffByRole(Role role) {
        return staffRepository.findByRole(role)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    private StaffDto.StaffResponseDto mapToDto(Staff staff) {
        return StaffDto.StaffResponseDto.builder()
                .id(staff.getId())
                .username(staff.getUsername())
                .fullName(staff.getFullName())
                .email(staff.getEmail())
                .phone(staff.getPhone())
                .age(staff.getAge())
                .role(staff.getRole())
                .active(staff.isActive())
                .createdAt(staff.getCreatedAt())
                .updatedAt(staff.getUpdatedAt())
                .build();
    }
}