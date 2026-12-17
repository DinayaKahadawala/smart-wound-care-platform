package com.globecare.smart_wound_care_backend.common.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

/**
 * Handles creation and validation of JWT authentication tokens.
 *
 * The token identifies the logged-in user and stores
 * information such as username, role and staff ID.
 */
@Service
public class JwtService {

    /*
     * Development secret key for Sprint 1.
     *
     * Later, this should be moved to application.properties
     * or an environment variable instead of being stored
     * directly in source code.
     */
    private static final String SECRET_KEY =
            "GlobeCareSprint1SecureJwtSecretKey2026Development";

    // Token remains valid for 8 hours.
    private static final long EXPIRATION_TIME =
            8 * 60 * 60 * 1000L;


    /**
     * Creates a JWT token for an authenticated user.
     */
    public String generateToken(User user) {

        Date now = new Date();

        Date expiration =
                new Date(now.getTime() + EXPIRATION_TIME);

        return Jwts.builder()

                // Username identifies the logged-in account.
                .subject(user.getUsername())

                // Store role inside the token.
                .claim(
                        "role",
                        user.getRole().name()
                )

                // Store staff ID such as R001 or D001.
                .claim(
                        "staffId",
                        user.getStaffId()
                )

                .issuedAt(now)
                .expiration(expiration)

                // Cryptographically sign the token.
                .signWith(getSigningKey())

                .compact();
    }


    /**
     * Creates a JWT token for an authenticated PATIENT PORTAL account.
     *
     * Patients authenticate through a completely separate table
     * (PatientAccount) from staff (User), so this is a parallel method
     * to generateToken(User) rather than a reuse of it.
     *
     * The token subject is the patient's own patientId (e.g. PT-2026-0008)
     * rather than their chosen username, because every patient-facing
     * endpoint in this API is already keyed by patientId
     * (/api/patients/{patientId}/...). Keeping subject == patientId lets
     * PatientAccessGuard compare "who is asking" against "whose record is
     * this" with a plain equality check, the same way staff endpoints
     * already read authentication.getName().
     */
    public String generatePatientToken(String patientId, String username) {

        Date now = new Date();

        Date expiration =
                new Date(now.getTime() + EXPIRATION_TIME);

        return Jwts.builder()

                // Subject identifies the logged-in patient by patientId,
                // matching the {patientId} path variable used everywhere.
                .subject(patientId)

                // Distinguishes this from a staff token. Not one of the
                // staff User.Role values on purpose — PatientAccessGuard
                // and any future @PreAuthorize rule checks for ROLE_PATIENT
                // specifically.
                .claim(
                        "role",
                        "PATIENT"
                )

                // Kept for display purposes (e.g. "Logged in as jdoe123").
                .claim(
                        "username",
                        username
                )

                .issuedAt(now)
                .expiration(expiration)

                .signWith(getSigningKey())

                .compact();
    }


    /**
     * Reads all claims from a JWT token.
     *
     * If the token is invalid, modified or expired,
     * JJWT will throw an exception.
     */
    public Claims extractAllClaims(
            String token
    ) {

        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }


    /**
     * Extracts the username stored in the token subject.
     */
    public String extractUsername(
            String token
    ) {

        return extractAllClaims(token)
                .getSubject();
    }


    /**
     * Extracts the user's role from the token.
     */
    public String extractRole(
            String token
    ) {

        return extractAllClaims(token)
                .get(
                        "role",
                        String.class
                );
    }


    /**
     * Extracts the staff ID from the token.
     */
    public String extractStaffId(
            String token
    ) {

        return extractAllClaims(token)
                .get(
                        "staffId",
                        String.class
                );
    }


    /**
     * Checks whether the token has expired.
     */
    public boolean isTokenExpired(
            String token
    ) {

        Date expiration =
                extractAllClaims(token)
                        .getExpiration();

        return expiration.before(
                new Date()
        );
    }


    /**
     * Validates whether the token belongs to the
     * expected username and is still active.
     */
    public boolean isTokenValid(
            String token,
            String username
    ) {

        String tokenUsername =
                extractUsername(token);

        return tokenUsername.equals(username)
                && !isTokenExpired(token);
    }


    /**
     * Converts our secret text into the cryptographic
     * key used to sign and verify JWT tokens.
     */
    private SecretKey getSigningKey() {

        return Keys.hmacShaKeyFor(
                SECRET_KEY.getBytes(
                        StandardCharsets.UTF_8
                )
        );
    }
}