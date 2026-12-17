package com.globecare.smart_wound_care_backend.common.security;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class UserDataInitializer {

    // Seeds a single bootstrap ADMINISTRATOR account so someone can log in
    // and create every other real staff account through Staff Management.
    // No other roles are seeded — those are created for real via the UI now.
    @Bean
    public CommandLineRunner initializeUsers(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {
            seed(userRepository, passwordEncoder, "admin", "admin123", User.Role.ADMINISTRATOR, "A001");
        };
    }

    private void seed(UserRepository repo, PasswordEncoder encoder,
                      String username, String rawPassword, User.Role role, String staffId) {
        if (repo.findByUsername(username).isEmpty()) {
            repo.save(new User(username, encoder.encode(rawPassword), role, staffId));
        }
    }
}