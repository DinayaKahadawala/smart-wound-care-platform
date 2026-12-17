package com.globecare.smart_wound_care_backend.common.auth.controller;

import com.globecare.smart_wound_care_backend.common.auth.dto.LoginRequest;
import com.globecare.smart_wound_care_backend.common.auth.dto.LoginResponse;
import com.globecare.smart_wound_care_backend.common.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Handles authentication endpoints such as login.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(
            AuthService authService
    ) {
        this.authService = authService;
    }

    /**
     * Authenticates a user and returns a JWT token
     * together with role and staff information.
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request
    ) {

        LoginResponse response =
                authService.login(request);

        return ResponseEntity.ok(response);
    }
}
