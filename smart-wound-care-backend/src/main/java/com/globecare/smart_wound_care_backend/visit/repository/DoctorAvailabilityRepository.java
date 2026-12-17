package com.globecare.smart_wound_care_backend.visit.repository;

import com.globecare.smart_wound_care_backend.visit.entity.DoctorAvailability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface DoctorAvailabilityRepository
        extends JpaRepository<DoctorAvailability, Long> {

    List<DoctorAvailability> findByDoctorIdAndAvailableDateAndAvailableTrue(
            String doctorId,
            LocalDate availableDate
    );

    List<DoctorAvailability> findByDoctorIdAndAvailableTrue(
            String doctorId
    );

    List<DoctorAvailability> findByAvailableDateAndAvailableTrue(
            LocalDate availableDate
    );
}
