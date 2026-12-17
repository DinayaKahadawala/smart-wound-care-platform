package com.globecare.smart_wound_care_backend.common.auth.service;

import com.globecare.smart_wound_care_backend.common.auth.dto.LoginRequest;
import com.globecare.smart_wound_care_backend.common.auth.dto.LoginResponse;
import com.globecare.smart_wound_care_backend.common.security.JwtService;
import com.globecare.smart_wound_care_backend.common.security.User;
import com.globecare.smart_wound_care_backend.common.security.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Handles authentication logic for system users.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;


    /**
     * Constructor injection.
     *
     * Spring automatically provides these dependencies
     * when AuthService is created.
     */
    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }


    /**
     * Authenticates a user using username and password.
     */
    public LoginResponse login(
            LoginRequest request
    ) {

        // =====================================================
        // STEP 1 - FIND USER
        // =====================================================

        User user = userRepository
                .findByUsername(request.getUsername())
                .orElseThrow(
                        () -> new IllegalArgumentException(
                                "Invalid username or password"
                        )
                );


        // =====================================================
        // STEP 2 - CHECK ACCOUNT STATUS
        // =====================================================

        if (!user.isActive()) {

            throw new IllegalArgumentException(
                    "User account is inactive"
            );
        }


        // =====================================================
        // STEP 3 - VERIFY PASSWORD
        // =====================================================

        boolean passwordMatches =
                passwordEncoder.matches(
                        request.getPassword(),
                        user.getPassword()
                );

        if (!passwordMatches) {

            /*
             * We intentionally use the same message as an
             * unknown username so login does not reveal
             * which usernames exist in the system.
             */
            throw new IllegalArgumentException(
                    "Invalid username or password"
            );
        }


        // =====================================================
        // STEP 4 - GENERATE JWT TOKEN
        // =====================================================

        String token =
                jwtService.generateToken(user);


        // =====================================================
        // STEP 5 - RETURN LOGIN DETAILS
        // =====================================================

        return new LoginResponse(
                token,
                user.getUsername(),
                user.getRole().name(),
                user.getStaffId()
        );
    }
}
