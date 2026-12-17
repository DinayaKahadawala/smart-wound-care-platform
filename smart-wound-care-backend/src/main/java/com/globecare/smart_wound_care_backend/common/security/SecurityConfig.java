package com.globecare.smart_wound_care_backend.common.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth

                        // Public: staff login, patient portal login/activate/change-password
                        // (its own auth entry points — there's obviously no token yet at the
                        // point someone is trying to get one), uploaded consent docs.
                        .requestMatchers("/api/auth/login").permitAll()
                        .requestMatchers("/api/patient-accounts/**").permitAll()
                        .requestMatchers("/uploads/**").permitAll()

                        // Epic 1 / Patient Portal (EP02) — patient-record endpoints now
                        // require a real token (staff JWT or the patient's own JWT from
                        // /api/patient-accounts/login). Previously these were permitAll,
                        // meaning ANY unauthenticated caller who knew or guessed a patient
                        // ID could read their medical history, consents and follow-ups.
                        // "Authenticated" alone isn't enough for a patient-shaped record
                        // though — a patient token still shouldn't be able to read a
                        // DIFFERENT patient's data just by changing the ID in the URL, so
                        // the per-record ownership check now lives as @PreAuthorize on each
                        // controller method (see PatientAccessGuard), not here. This block
                        // just makes sure some valid token is required at all.
                        .requestMatchers("/api/patients/**").authenticated()
                        .requestMatchers("/api/consents/**").authenticated()
                        .requestMatchers("/api/follow-ups/**").authenticated()
                        .requestMatchers("/api/wound-cases/**").authenticated()
                        .requestMatchers("/api/assessments/**").authenticated()

                        // Epic 3 — patients reading their own appointments/queue history
                        // only need to be authenticated; @PreAuthorize on those two
                        // controller methods enforces the "own record only" rule. This has
                        // to be listed before the broader /api/appointments/** and
                        // /api/queue/** rules below, since Spring Security uses the first
                        // matching rule.
                        .requestMatchers("/api/appointments/patient/**").authenticated()
                        .requestMatchers("/api/queue/patient/**").authenticated()

                        .requestMatchers("/api/doctor-availability/**", "/api/appointments/**",
                                "/api/queue/check-in", "/api/queue/waiting").hasRole("RECEPTIONIST")
                        .requestMatchers("/api/queue/doctor/**").hasRole("DOCTOR")
                        .requestMatchers("/api/queue/*/status").hasAnyRole("RECEPTIONIST", "DOCTOR")
                        // These three were previously left to fall through to the generic
                        // "authenticated()" catch-all at the bottom with no role check at
                        // all — harmless while the patient portal had no token to present,
                        // but that's no longer true now that patients get a real JWT, so
                        // they're pinned to staff roles explicitly.
                        .requestMatchers("/api/queue/skipped", "/api/queue/completed-today")
                        .hasAnyRole("RECEPTIONIST", "DOCTOR", "NURSE", "ADMINISTRATOR", "BRANCH_MANAGER")
                        .requestMatchers("/api/queue/*/remove").hasRole("RECEPTIONIST")

                        // Epic 4 (Admin/Billing) — AAM-01..09
                        .requestMatchers("/api/staff/**").hasRole("ADMINISTRATOR")
                        // Billing, approvals, analytics and reports: Branch Manager and
                        // Administrator (Receptionist for billing). Receptionists SUBMIT refund/cancel/edit requests; only the Branch
                        // Manager can list/decide them. Must come before the wildcard.
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/billing/approvals/request")
                        .hasAnyRole("RECEPTIONIST", "BRANCH_MANAGER", "ADMINISTRATOR")
                        .requestMatchers("/api/billing/approvals/**").hasAnyRole("BRANCH_MANAGER", "ADMINISTRATOR")
                        .requestMatchers("/api/billing/**").hasAnyRole("RECEPTIONIST", "ADMINISTRATOR", "BRANCH_MANAGER")
                        .requestMatchers("/api/analytics/**").hasAnyRole("BRANCH_MANAGER", "ADMINISTRATOR")

                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}