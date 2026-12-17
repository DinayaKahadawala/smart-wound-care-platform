package com.globecare.smart_wound_care_backend.clinical.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "dressing_record")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DressingRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "dressing_id")
    private Long id;

    @Column(name = "assessment_id", nullable = false)
    private Long assessmentId;

    @Column(name = "dressing_date")
    private LocalDateTime recordDate;

    @Column(name = "dressing_type", columnDefinition = "TEXT")
    private String dressingType;

    @Column(name = "material_used")
    private String materialUsed;

    @Column(name = "next_dressing_date")
    private LocalDateTime nextDressingDate;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String observations;

    private String nurseName;
}