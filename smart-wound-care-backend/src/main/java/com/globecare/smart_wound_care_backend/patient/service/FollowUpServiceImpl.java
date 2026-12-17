package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.FollowUpRequest;
import com.globecare.smart_wound_care_backend.patient.dto.FollowUpResponse;
import com.globecare.smart_wound_care_backend.patient.dto.ScheduleAppointmentRequest;
import com.globecare.smart_wound_care_backend.patient.entity.FollowUp;
import com.globecare.smart_wound_care_backend.patient.repository.FollowUpRepository;
import com.globecare.smart_wound_care_backend.patient.repository.PatientRepository;
import com.globecare.smart_wound_care_backend.visit.entity.Appointment;
import com.globecare.smart_wound_care_backend.visit.repository.AppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class FollowUpServiceImpl implements FollowUpService {

    @Autowired
    private FollowUpRepository followUpRepository;

    @Autowired
    private PatientRepository patientRepository;

    // Same Spring Boot application as the Visit module, so this is a
    // normal in-process dependency — not a network call to another service.
    @Autowired
    private AppointmentRepository appointmentRepository;

    @Override
    public FollowUpResponse createFollowUp(String patientId, FollowUpRequest request) {
        if (!patientRepository.existsById(patientId)) {
            throw new RuntimeException("Patient not found with ID: " + patientId);
        }

        FollowUp followUp = new FollowUp();
        followUp.setPatientId(patientId);
        followUp.setReason(request.getReason());
        followUp.setDueDate(request.getDueDate());
        followUp.setNotes(request.getNotes());
        followUp.setCreatedBy(request.getCreatedBy());
        followUp.setDoctorId(request.getDoctorId());
        followUp.setStatus("PENDING");
        followUp.setCreatedAt(LocalDateTime.now());
        followUp.setUpdatedAt(LocalDateTime.now());

        FollowUp saved = followUpRepository.save(followUp);
        return mapToResponse(saved);
    }

    @Override
    public List<FollowUpResponse> getFollowUps(String patientId) {
        return followUpRepository.findByPatientIdOrderByDueDateAsc(patientId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<FollowUpResponse> getAllFollowUps() {
        return followUpRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public FollowUpResponse getById(Long followUpId) {
        FollowUp followUp = followUpRepository.findById(followUpId)
                .orElseThrow(() -> new RuntimeException("Follow-up record not found"));
        return mapToResponse(followUp);
    }

    @Override
    public FollowUpResponse scheduleAppointment(Long followUpId, ScheduleAppointmentRequest request) {
        FollowUp followUp = followUpRepository.findById(followUpId)
                .orElseThrow(() -> new RuntimeException("Follow-up record not found"));

        if (!"PENDING".equals(followUp.getStatus())) {
            throw new RuntimeException("Only PENDING follow-ups can be scheduled");
        }

        if (request.getAppointmentId() == null) {
            throw new RuntimeException("appointmentId is required to schedule this follow-up");
        }

        // Confirm the appointment actually exists in EP03 before linking to it.
        Appointment appointment = appointmentRepository.findById(request.getAppointmentId())
                .orElseThrow(() -> new RuntimeException(
                        "No EP03 appointment found with ID: " + request.getAppointmentId()));

        followUp.setAppointmentId(String.valueOf(appointment.getId()));
        followUp.setStatus("SCHEDULED");
        followUp.setUpdatedAt(LocalDateTime.now());

        FollowUp updated = followUpRepository.save(followUp);
        return mapToResponse(updated);
    }

    @Override
    public FollowUpResponse markCompleted(Long followUpId) {
        FollowUp followUp = followUpRepository.findById(followUpId)
                .orElseThrow(() -> new RuntimeException("Follow-up record not found"));

        if (!"SCHEDULED".equals(followUp.getStatus())) {
            throw new RuntimeException("Only SCHEDULED follow-ups can be marked completed");
        }

        followUp.setStatus("COMPLETED");
        followUp.setUpdatedAt(LocalDateTime.now());
        FollowUp updated = followUpRepository.save(followUp);
        return mapToResponse(updated);
    }

    @Override
    public FollowUpResponse markMissed(Long followUpId, String reason) {
        FollowUp followUp = followUpRepository.findById(followUpId)
                .orElseThrow(() -> new RuntimeException("Follow-up record not found"));

        if (!"SCHEDULED".equals(followUp.getStatus())) {
            throw new RuntimeException("Only SCHEDULED follow-ups can be marked missed");
        }

        followUp.setStatus("MISSED");
        if (reason != null && !reason.isBlank()) {
            followUp.setMissedReason(reason.trim());
        }
        followUp.setUpdatedAt(LocalDateTime.now());
        FollowUp updated = followUpRepository.save(followUp);
        return mapToResponse(updated);
    }

    @Override
    public void markCompletedByAppointmentId(Long appointmentId) {
        followUpRepository.findByAppointmentId(String.valueOf(appointmentId))
                .filter(f -> "SCHEDULED".equals(f.getStatus()))
                .ifPresent(f -> {
                    f.setStatus("COMPLETED");
                    f.setUpdatedAt(LocalDateTime.now());
                    followUpRepository.save(f);
                });
    }

    @Override
    public void markMissedByAppointmentId(Long appointmentId) {
        // System/EP03-triggered no-show — no receptionist present to supply a
        // reason, so missedReason is left unset here
        followUpRepository.findByAppointmentId(String.valueOf(appointmentId))
                .filter(f -> "SCHEDULED".equals(f.getStatus()))
                .ifPresent(f -> {
                    f.setStatus("MISSED");
                    f.setUpdatedAt(LocalDateTime.now());
                    followUpRepository.save(f);
                });
    }

    @Override
    public List<FollowUpResponse> getByStatus(String status) {
        return followUpRepository.findByStatus(status)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private FollowUpResponse mapToResponse(FollowUp followUp) {
        FollowUpResponse response = new FollowUpResponse();
        response.setId(followUp.getId());
        response.setPatientId(followUp.getPatientId());
        response.setReason(followUp.getReason());
        response.setDueDate(followUp.getDueDate());
        response.setStatus(followUp.getStatus());
        response.setNotes(followUp.getNotes());
        response.setCreatedBy(followUp.getCreatedBy());
        response.setDoctorId(followUp.getDoctorId());
        response.setAppointmentId(followUp.getAppointmentId());
        response.setMissedReason(followUp.getMissedReason());
        response.setCreatedAt(followUp.getCreatedAt());

        // Read the real date/time from EP03's Appointment instead of
        // storing a duplicate copy on the FollowUp record.
        if (followUp.getAppointmentId() != null) {
            try {
                Long appointmentId = Long.valueOf(followUp.getAppointmentId());

                appointmentRepository.findById(appointmentId).ifPresent(a -> {
                    response.setAppointmentDate(a.getAppointmentDate());
                    response.setAppointmentTime(
                            a.getAppointmentTime() != null ? a.getAppointmentTime().toString() : null
                    );
                });
            } catch (NumberFormatException ex) {

            }
        }

        patientRepository.findById(followUp.getPatientId())
                .ifPresent(p -> response.setPatientName(p.getFirstName() + " " + p.getLastName()));

        return response;
    }

    @Override
    public void deleteFollowUp(Long followUpId) {
        FollowUp followUp = followUpRepository.findById(followUpId)
                .orElseThrow(() -> new RuntimeException("Follow-up record not found"));
        if (!"PENDING".equals(followUp.getStatus())) {
            throw new RuntimeException("Only PENDING follow-ups can be deleted");
        }
        followUpRepository.deleteById(followUpId);
    }
}