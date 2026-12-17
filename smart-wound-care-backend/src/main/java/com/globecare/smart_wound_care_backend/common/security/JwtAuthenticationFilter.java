package com.globecare.smart_wound_care_backend.common.security;

import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Reads JWT tokens from incoming HTTP requests.
 *
 * Expected header format:
 * Authorization: Bearer <token>
 */
@Component
public class JwtAuthenticationFilter
        extends OncePerRequestFilter {

    private final JwtService jwtService;

    public JwtAuthenticationFilter(
            JwtService jwtService
    ) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        // Read the Authorization header.
        String authorizationHeader =
                request.getHeader("Authorization");

        /*
         * If there is no Bearer token,
         * continue without authentication.
         *
         * Spring Security will later decide whether
         * the requested endpoint requires authentication.
         */
        if (authorizationHeader == null
                || !authorizationHeader.startsWith("Bearer ")) {

            filterChain.doFilter(
                    request,
                    response
            );

            return;
        }

        // Remove "Bearer " and keep only the JWT token.
        String token =
                authorizationHeader.substring(7);

        try {

            // Read user information from the JWT.
            String username =
                    jwtService.extractUsername(token);

            String role =
                    jwtService.extractRole(token);

            /*
             * Only authenticate if Spring Security
             * has not already authenticated this request.
             */
            if (username != null
                    && SecurityContextHolder
                    .getContext()
                    .getAuthentication() == null) {

                /*
                 * Spring Security expects roles in the form:
                 * ROLE_RECEPTIONIST
                 * ROLE_DOCTOR
                 */
                SimpleGrantedAuthority authority =
                        new SimpleGrantedAuthority(
                                "ROLE_" + role
                        );

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                username,
                                null,
                                List.of(authority)
                        );

                // Store authenticated user in Spring Security context.
                SecurityContextHolder
                        .getContext()
                        .setAuthentication(authentication);
            }

        } catch (JwtException | IllegalArgumentException exception) {

            /*
             * Invalid, expired or modified JWT.
             *
             * We do not authenticate the request.
             * Spring Security will reject protected endpoints.
             */
            SecurityContextHolder.clearContext();
        }

        // Continue to the requested API endpoint.
        filterChain.doFilter(
                request,
                response
        );
    }
}
