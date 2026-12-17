package com.globecare.smart_wound_care_backend.clinical.service;

import com.globecare.smart_wound_care_backend.clinical.dto.TreatmentNoteDto;
import com.globecare.smart_wound_care_backend.clinical.entity.TreatmentNote;
import com.globecare.smart_wound_care_backend.clinical.entity.Wound;
import com.globecare.smart_wound_care_backend.clinical.entity.WoundFollowUp;
import com.globecare.smart_wound_care_backend.clinical.repository.TreatmentNoteRepository;
import com.globecare.smart_wound_care_backend.clinical.repository.WoundAssessmentRepository;
import com.globecare.smart_wound_care_backend.clinical.repository.WoundFollowUpRepository;
import com.globecare.smart_wound_care_backend.clinical.repository.WoundRepository;
import com.globecare.smart_wound_care_backend.patient.entity.FollowUp;
import com.globecare.smart_wound_care_backend.patient.repository.FollowUpRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TreatmentNoteService {
    private final TreatmentNoteRepository repository;
    private final WoundAssessmentRepository assessmentRepository;
    private final WoundRepository woundRepository;
    private final WoundFollowUpRepository woundFollowUpRepository;
    private final FollowUpRepository followUpRepository;

    public List<TreatmentNoteDto> getNotesByAssessmentId(Long assessmentId) {
        return repository.findByAssessmentIdOrderByTreatmentDateDesc(assessmentId)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public TreatmentNoteDto createNote(TreatmentNoteDto dto) {
        TreatmentNote entity = new TreatmentNote();
        entity.setAssessmentId(dto.getAssessmentId());
        entity.setTreatmentDate(dto.getTreatmentDate());
        entity.setProviderName(dto.getProviderName());
        entity.setDescription(dto.getDescription());
        entity.setInstructions(dto.getInstructions());
        entity.setFollowUpRequired(dto.getFollowUpRequired());
        entity.setNextAssessmentDate(dto.getNextAssessmentDate());
        entity.setFollowUpReason(dto.getFollowUpReason());
        entity.setFollowUpReminder(dto.getFollowUpReminder());

        TreatmentNote saved = repository.save(entity);
        syncFollowUp(saved, null, null);
        return mapToDto(saved);
    }

    @Transactional
    public TreatmentNoteDto updateNote(Long id, TreatmentNoteDto dto) {
        TreatmentNote entity = repository.findById(id).orElseThrow();
        String oldDate = entity.getNextAssessmentDate();
        String oldReason = entity.getFollowUpReason();
        entity.setTreatmentDate(dto.getTreatmentDate());
        entity.setProviderName(dto.getProviderName());
        entity.setDescription(dto.getDescription());
        entity.setInstructions(dto.getInstructions());
        entity.setFollowUpRequired(dto.getFollowUpRequired());
        entity.setNextAssessmentDate(dto.getNextAssessmentDate());
        entity.setFollowUpReason(dto.getFollowUpReason());
        entity.setFollowUpReminder(dto.getFollowUpReminder());

        TreatmentNote saved = repository.save(entity);
        syncFollowUp(saved, oldDate, oldReason);
        return mapToDto(saved);
    }

    public void deleteNote(Long id) {
        repository.deleteById(id);
    }

    // A note saying "Follow-up required: Yes" must create a real follow-up:
    //  - wound_follow_up : the wound-level recheck for this assessment
    //  - follow_up       : the patient follow-up the receptionist and doctor
    //                      follow-up pages read (so it can be booked)
    // "No" cancels any still-pending ones. oldDate / oldReason identify the
    // follow-up this note created earlier, so edits update it, not duplicate it.
    private void syncFollowUp(TreatmentNote note, String oldDate, String oldReason) {
        boolean required = "Yes".equalsIgnoreCase(note.getFollowUpRequired());
        LocalDate dueDate = parseDate(note.getNextAssessmentDate());
        LocalDate oldDue = parseDate(oldDate);
        String reason = (note.getFollowUpReason() == null || note.getFollowUpReason().isBlank())
                ? "Wound follow-up" : note.getFollowUpReason().trim();
        String oldReasonText = (oldReason == null || oldReason.isBlank()) ? "Wound follow-up" : oldReason.trim();

        Wound wound = assessmentRepository.findById(note.getAssessmentId())
                .flatMap(a -> woundRepository.findById(a.getWoundCaseId()))
                .orElse(null);

        // ---- wound_follow_up ----
        WoundFollowUp wf = woundFollowUpRepository.findByAssessmentId(note.getAssessmentId()).stream()
                .filter(f -> "PENDING".equals(f.getStatus()))
                .findFirst().orElse(null);

        if (!required || dueDate == null) {
            if (wf != null) { wf.setStatus("CANCELLED"); woundFollowUpRepository.save(wf); }
        } else if (wf != null) {
            wf.setScheduledDate(dueDate);
            wf.setReason(reason);
            woundFollowUpRepository.save(wf);
        } else {
            woundFollowUpRepository.save(WoundFollowUp.builder()
                    .assessmentId(note.getAssessmentId())
                    .scheduledDate(dueDate)
                    .reason(reason)
                    .status("PENDING")
                    .notes(note.getInstructions())
                    .reminderSent(false)
                    .createdAt(LocalDateTime.now())
                    .build());
        }

        // ---- follow_up (receptionist / doctor pages) ----
        if (wound == null || wound.getPatientId() == null) return;
        String patientId = wound.getPatientId();

        LocalDate matchDate = oldDue != null ? oldDue : dueDate;
        String matchReason = oldDate != null ? oldReasonText : reason;
        FollowUp existing = followUpRepository.findByPatientIdOrderByDueDateAsc(patientId).stream()
                .filter(f -> "PENDING".equals(f.getStatus()))
                .filter(f -> f.getDueDate() != null && f.getDueDate().equals(matchDate))
                .filter(f -> matchReason.equals(f.getReason()))
                .findFirst().orElse(null);

        if (!required || dueDate == null) {
            if (existing != null) followUpRepository.delete(existing);
            return;
        }
        if (existing == null) {
            existing = new FollowUp();
            existing.setPatientId(patientId);
            existing.setStatus("PENDING");
            existing.setCreatedAt(LocalDateTime.now());
        }
        existing.setReason(reason);
        existing.setDueDate(dueDate);
        existing.setNotes(note.getInstructions());
        existing.setCreatedBy(note.getProviderName());
        existing.setDoctorId(wound.getDoctorId());
        existing.setUpdatedAt(LocalDateTime.now());
        followUpRepository.save(existing);
    }

    private LocalDate parseDate(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return LocalDate.parse(value.trim().substring(0, Math.min(10, value.trim().length())));
        } catch (Exception e) {
            return null;
        }
    }

    private TreatmentNoteDto mapToDto(TreatmentNote entity) {
        TreatmentNoteDto dto = new TreatmentNoteDto();
        dto.setId(entity.getId());
        dto.setAssessmentId(entity.getAssessmentId());
        dto.setTreatmentDate(entity.getTreatmentDate());
        dto.setProviderName(entity.getProviderName());
        dto.setDescription(entity.getDescription());
        dto.setInstructions(entity.getInstructions());
        dto.setFollowUpRequired(entity.getFollowUpRequired());
        dto.setNextAssessmentDate(entity.getNextAssessmentDate());
        dto.setFollowUpReason(entity.getFollowUpReason());
        dto.setFollowUpReminder(entity.getFollowUpReminder());
        return dto;
    }
}