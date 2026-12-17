package com.globecare.smart_wound_care_backend.visit.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "doctor_availability")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DoctorAvailability {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Galle is the pilot branch for the current MVP.
     */
    @Column(nullable = false)
    @Builder.Default
    private String branchId = "GAL001";

    /**
     * ID of the doctor whose availability is being defined.
     */
    @Column(nullable = false)
    private String doctorId;

    /**
     * Date on which the doctor is available.
     */
    @Column(nullable = false)
    private LocalDate availableDate;

    /**
     * Beginning of the doctor's consultation period.
     */
    @Column(nullable = false)
    private LocalTime startTime;

    /**
     * End of the doctor's consultation period.
     */
    @Column(nullable = false)
    private LocalTime endTime;

    /**
     * Allows availability to be temporarily disabled
     * without deleting the record.
     */
    @Column(nullable = false)
    @Builder.Default
    private Boolean available = true;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();

        if (branchId == null) {
            branchId = "GAL001";
        }

        if (available == null) {
            available = true;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
