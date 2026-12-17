package com.globecare.smart_wound_care_backend.visit.controller;

import com.globecare.smart_wound_care_backend.visit.dto.DoctorAvailabilityRequest;
import com.globecare.smart_wound_care_backend.visit.dto.DoctorAvailabilityResponse;
import com.globecare.smart_wound_care_backend.visit.service.DoctorAvailabilityService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/doctor-availability")
public class DoctorAvailabilityController {

    private final DoctorAvailabilityService doctorAvailabilityService;

    public DoctorAvailabilityController(
            DoctorAvailabilityService doctorAvailabilityService
    ) {
        this.doctorAvailabilityService = doctorAvailabilityService;
    }

    /**
     * SA-06:
     * Doctor creates a new availability period.
     */
    @PostMapping
    public ResponseEntity<DoctorAvailabilityResponse> createAvailability(
            @Valid @RequestBody DoctorAvailabilityRequest request
    ) {
        DoctorAvailabilityResponse response =
                doctorAvailabilityService.createAvailability(request);

        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    /**
     * SA-02:
     * Receptionist views a doctor's availability
     * for a selected date.
     */
    @GetMapping
    public ResponseEntity<List<DoctorAvailabilityResponse>> getDoctorAvailability(
            @RequestParam String doctorId,
            @RequestParam LocalDate date
    ) {
        List<DoctorAvailabilityResponse> response =
                doctorAvailabilityService.getDoctorAvailability(
                        doctorId,
                        date
                );

        return ResponseEntity.ok(response);
    }

    /**
     * SA-06:
     * Doctor views all active availability records.
     */
    @GetMapping("/doctor/{doctorId}")
    public ResponseEntity<List<DoctorAvailabilityResponse>>
    getAllAvailabilityForDoctor(
            @PathVariable String doctorId
    ) {
        List<DoctorAvailabilityResponse> response =
                doctorAvailabilityService.getAllAvailabilityForDoctor(
                        doctorId
                );

        return ResponseEntity.ok(response);
    }
}