package com.globecare.smart_wound_care_backend.visit.service;

import com.globecare.smart_wound_care_backend.visit.dto.DoctorAvailabilityRequest;
import com.globecare.smart_wound_care_backend.visit.dto.DoctorAvailabilityResponse;
import com.globecare.smart_wound_care_backend.visit.entity.DoctorAvailability;
import com.globecare.smart_wound_care_backend.visit.repository.DoctorAvailabilityRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class DoctorAvailabilityService {

    private final DoctorAvailabilityRepository doctorAvailabilityRepository;

    public DoctorAvailabilityService(
            DoctorAvailabilityRepository doctorAvailabilityRepository
    ) {
        this.doctorAvailabilityRepository = doctorAvailabilityRepository;
    }

    /**
     * SA-06:
     * Doctor creates an available consultation period.
     */
    public DoctorAvailabilityResponse createAvailability(
            DoctorAvailabilityRequest request
    ) {

        // Start time must be before end time.
        if (!request.getStartTime().isBefore(request.getEndTime())) {
            throw new IllegalArgumentException(
                    "Start time must be before end time"
            );
        }

        DoctorAvailability availability = DoctorAvailability.builder()
                .branchId("GAL001")
                .doctorId(request.getDoctorId())
                .availableDate(request.getAvailableDate())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .available(true)
                .build();

        DoctorAvailability savedAvailability =
                doctorAvailabilityRepository.save(availability);

        return convertToResponse(savedAvailability);
    }

    /**
     * SA-02:
     * Receptionist views a doctor's available periods
     * for a selected date.
     */
    public List<DoctorAvailabilityResponse> getDoctorAvailability(
            String doctorId,
            LocalDate date
    ) {

        return doctorAvailabilityRepository
                .findByDoctorIdAndAvailableDateAndAvailableTrue(
                        doctorId,
                        date
                )
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /**
     * SA-06:
     * Doctor can view all currently active availability records.
     */
    public List<DoctorAvailabilityResponse> getAllAvailabilityForDoctor(
            String doctorId
    ) {

        return doctorAvailabilityRepository
                .findByDoctorIdAndAvailableTrue(doctorId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    /**
     * Converts the database entity into the response
     * object returned through the API.
     */
    private DoctorAvailabilityResponse convertToResponse(
            DoctorAvailability availability
    ) {

        return new DoctorAvailabilityResponse(
                availability.getId(),
                availability.getBranchId(),
                availability.getDoctorId(),
                availability.getAvailableDate(),
                availability.getStartTime(),
                availability.getEndTime(),
                availability.getAvailable(),
                availability.getCreatedAt(),
                availability.getUpdatedAt()
        );
    }
}
