package com.globecare.smart_wound_care_backend.visit.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String branchId = "GAL001";

    @Column(nullable = false, length = 50)
    private String patientId;

    private Long appointmentId;

    private Long queueEntryId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private NotificationType type;

    @Column(nullable = false, length = 500)
    private String message;

    @Builder.Default
    @Column(nullable = false)
    private Boolean readStatus = false;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (branchId == null || branchId.isBlank()) {
            branchId = "GAL001";
        }

        if (readStatus == null) {
            readStatus = false;
        }

        createdAt = LocalDateTime.now();
    }

    public enum NotificationType {
        APPOINTMENT_REMINDER,
        FOLLOW_UP_REMINDER,
        QUEUE_NOTIFICATION
    }
}
