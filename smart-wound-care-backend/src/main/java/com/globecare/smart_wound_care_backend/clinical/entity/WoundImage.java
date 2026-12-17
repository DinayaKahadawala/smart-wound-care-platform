package com.globecare.smart_wound_care_backend.clinical.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "wound_image")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WoundImage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "image_id")
    private Long id;

    @Column(name = "wound_id", nullable = false)
    private Long woundCaseId;

    @Column(name = "image_url", nullable = false)
    private String imageUrl;

    @CreationTimestamp
    @Column(name = "capture_date")
    private LocalDateTime uploadDate;

    private String uploadedBy;

    @Column(name = "comments")
    private String description;

    @Builder.Default
    private Boolean active = true;
}