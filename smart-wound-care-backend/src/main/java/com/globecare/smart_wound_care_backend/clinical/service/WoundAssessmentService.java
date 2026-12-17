package com.globecare.smart_wound_care_backend.clinical.service;

import com.globecare.smart_wound_care_backend.clinical.dto.WoundAssessmentDto;
import com.globecare.smart_wound_care_backend.clinical.entity.WoundAssessment;
import com.globecare.smart_wound_care_backend.clinical.repository.WoundAssessmentRepository;
import com.globecare.smart_wound_care_backend.clinical.repository.WoundRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WoundAssessmentService {
    private final WoundAssessmentRepository repository;
    private final WoundRepository caseRepository;

    public List<WoundAssessmentDto> getAssessmentsByWoundCaseId(Long woundCaseId) {
        return repository.findByWoundCaseIdOrderByAssessmentDateDesc(woundCaseId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public WoundAssessmentDto getAssessmentById(Long id) {
        return repository.findById(id).map(this::mapToDto).orElseThrow();
    }

    public WoundAssessmentDto createAssessment(WoundAssessmentDto dto) {
        // 1. Enforce strict measurement validation
        if (dto.getLength() == null || dto.getLength() <= 0) {
            throw new IllegalArgumentException("Wound length must be greater than 0 cm.");
        }
        if (dto.getWidth() == null || dto.getWidth() <= 0) {
            throw new IllegalArgumentException("Wound width must be greater than 0 cm.");
        }
        if (dto.getDepth() != null && dto.getDepth() < 0) {
            throw new IllegalArgumentException("Wound depth cannot be negative.");
        }
        if (dto.getPainLevel() != null && (dto.getPainLevel() < 0 || dto.getPainLevel() > 10)) {
            throw new IllegalArgumentException("Pain level score must be between 0 and 10.");
        }

        // 2. Enforce Tissue Composition Percentage Validation (Must sum to 100%)
        if (dto.getGranulationPercent() != null || dto.getSloughPercent() != null ||
                dto.getNecroticPercent() != null || dto.getEpithelialPercent() != null) {
            int gran = dto.getGranulationPercent() != null ? dto.getGranulationPercent() : 0;
            int slough = dto.getSloughPercent() != null ? dto.getSloughPercent() : 0;
            int necr = dto.getNecroticPercent() != null ? dto.getNecroticPercent() : 0;
            int epi = dto.getEpithelialPercent() != null ? dto.getEpithelialPercent() : 0;
            int total = gran + slough + necr + epi;
            if (total != 100) {
                throw new IllegalArgumentException("Tissue percentages must total exactly 100% (currently " + total + "%).");
            }
        }

        WoundAssessment entity = new WoundAssessment();
        entity.setWoundCaseId(dto.getWoundCaseId());
        entity.setLength(dto.getLength());
        entity.setWidth(dto.getWidth());
        entity.setDepth(dto.getDepth());

        // Calculate area if length and width are present
        entity.setArea(dto.getLength() * dto.getWidth());

        entity.setTissueType(dto.getTissueType());
        entity.setWoundBedCondition(dto.getWoundBedCondition());
        entity.setExudateLevel(dto.getExudateLevel());
        entity.setExudateType(dto.getExudateType());
        entity.setOdor(dto.getOdor());
        entity.setPeriwoundCondition(dto.getPeriwoundCondition());
        entity.setPainLevel(dto.getPainLevel());
        entity.setInfectionIndicators(dto.getInfectionIndicators());
        entity.setClinicalNotes(dto.getClinicalNotes());
        entity.setAssessedBy(dto.getAssessedBy());

        // Additional form fields
        entity.setWoundLocation(dto.getWoundLocation());
        entity.setWoundType(dto.getWoundType());
        entity.setWoundEdges(dto.getWoundEdges());
        // treatmentDetails doubles as the doctor's dressing/treatment
        // instructions for the nurse in this workflow. nurseNotes is
        // deliberately NOT set here — it's only ever written by
        // completeNurseCare(), once the nurse has actually performed the
        // dressing, never at creation time.
        entity.setTreatmentDetails(dto.getTreatmentDetails());
        entity.setDoctorNotes(dto.getDoctorNotes());

        // Tissue Breakdown Percentages
        entity.setGranulationPercent(dto.getGranulationPercent());
        entity.setSloughPercent(dto.getSloughPercent());
        entity.setNecroticPercent(dto.getNecroticPercent());
        entity.setEpithelialPercent(dto.getEpithelialPercent());

        // Every new assessment is created by the doctor and always starts the
        // 3-stage workflow at the same point: doctor has recorded the exam +
        // dressing instructions, and it's now waiting for the nurse to
        // actually perform the dressing. Ignore whatever the client sent for
        // validationStatus (it used to default straight to PENDING_VALIDATION,
        // which skipped the nurse-care step entirely) — this is always the
        // entry point for a freshly-created assessment.
        entity.setValidationStatus("AWAITING_CARE");
        entity.setValidatedBy(null);
        entity.setValidatedDate(null);
        entity.setValidationNotes(null);

        // Follow-up Management
        entity.setFollowUpRequired(dto.getFollowUpRequired());
        entity.setNextAssessmentDate(dto.getNextAssessmentDate());
        entity.setFollowUpReason(dto.getFollowUpReason());
        entity.setTreatmentContinuation(dto.getTreatmentContinuation());
        entity.setFollowUpReminder(dto.getFollowUpReminder());
        entity.setFollowUpStatus(dto.getFollowUpStatus());

        WoundAssessment savedAssessment = repository.save(entity);

        // Auto-close case if follow-up is not required
        if (dto.getFollowUpRequired() != null && !dto.getFollowUpRequired()) {
            caseRepository.findById(dto.getWoundCaseId()).ifPresent(wound -> {
                String closingStatus = "Archived";
                if ("Healed".equalsIgnoreCase(dto.getFollowUpStatus())) {
                    closingStatus = "Healed";
                }

                if (!"Archived".equalsIgnoreCase(wound.getStatus()) && !"Healed".equalsIgnoreCase(wound.getStatus()) && !"CLOSED".equalsIgnoreCase(wound.getStatus())) {
                    wound.setStatus(closingStatus);
                    wound.setClosedDate(java.time.LocalDateTime.now());
                    caseRepository.save(wound);
                }
            });
        }

        return mapToDto(savedAssessment);
    }

    // Stage 2 of the workflow: the nurse has performed the dressing the
    // doctor prescribed (treatmentDetails) and uploaded wound photos
    // separately via /api/wound-images. This records what she actually did
    // and moves the assessment on to the doctor's validation queue. Can only
    // be called once per assessment, and only while it's still waiting on
    // the nurse — this is what stops a nurse (or a stale page) from
    // "completing" the same dressing twice or a doctor validating something
    // the nurse hasn't actually done yet.
    public WoundAssessmentDto completeNurseCare(Long id, com.globecare.smart_wound_care_backend.clinical.dto.NurseCareRequestDto request) {
        WoundAssessment entity = repository.findById(id)
                .orElseThrow(() -> new java.util.NoSuchElementException("Wound assessment not found with ID: " + id));

        if (!"AWAITING_CARE".equals(entity.getValidationStatus())) {
            throw new IllegalStateException(
                    "This assessment isn't awaiting nurse care (current status: " + entity.getValidationStatus() + ").");
        }

        entity.setNurseId(request.getNurseId());
        entity.setNurseNotes(request.getNurseNotes());
        entity.setValidationStatus("PENDING_VALIDATION");

        return mapToDto(repository.save(entity));
    }

    public WoundAssessmentDto validateAssessment(Long id, com.globecare.smart_wound_care_backend.clinical.dto.DoctorValidationRequestDto request) {
        WoundAssessment entity = repository.findById(id)
                .orElseThrow(() -> new java.util.NoSuchElementException("Wound assessment not found with ID: " + id));

        // Can't validate a dressing the nurse hasn't actually performed yet
        // (AWAITING_CARE), and can't re-validate something already resolved.
        if (!"PENDING_VALIDATION".equals(entity.getValidationStatus())) {
            throw new IllegalStateException(
                    "This assessment isn't pending validation (current status: " + entity.getValidationStatus() + ").");
        }

        String outcome = request.getValidationStatus() != null ? request.getValidationStatus() : "VALIDATED";
        entity.setValidatedBy(request.getValidatedBy());
        entity.setValidatedDate(java.time.LocalDateTime.now());
        entity.setValidationNotes(request.getValidationNotes());

        if ("REJECTED_REVISION".equals(outcome)) {
            // Send it back to the nurse rather than leaving it dead-ended —
            // she can see validationNotes for what to redo and complete
            // the dressing again, which will re-queue it for validation.
            entity.setValidationStatus("AWAITING_CARE");
        } else {
            entity.setValidationStatus(outcome);
        }

        return mapToDto(repository.save(entity));
    }

    private WoundAssessmentDto mapToDto(WoundAssessment entity) {
        WoundAssessmentDto dto = new WoundAssessmentDto();
        dto.setId(entity.getId());
        dto.setWoundCaseId(entity.getWoundCaseId());
        dto.setAssessmentDate(entity.getAssessmentDate());
        dto.setLength(entity.getLength());
        dto.setWidth(entity.getWidth());
        dto.setDepth(entity.getDepth());
        dto.setArea(entity.getArea());
        dto.setTissueType(entity.getTissueType());
        dto.setWoundBedCondition(entity.getWoundBedCondition());
        dto.setExudateLevel(entity.getExudateLevel());
        dto.setExudateType(entity.getExudateType());
        dto.setOdor(entity.getOdor());
        dto.setPeriwoundCondition(entity.getPeriwoundCondition());
        dto.setPainLevel(entity.getPainLevel());
        dto.setInfectionIndicators(entity.getInfectionIndicators());
        dto.setClinicalNotes(entity.getClinicalNotes());
        dto.setAssessedBy(entity.getAssessedBy());

        dto.setWoundLocation(entity.getWoundLocation());
        dto.setWoundType(entity.getWoundType());
        dto.setWoundEdges(entity.getWoundEdges());
        dto.setTreatmentDetails(entity.getTreatmentDetails());
        dto.setNurseNotes(entity.getNurseNotes());
        dto.setDoctorNotes(entity.getDoctorNotes());
        dto.setNurseId(entity.getNurseId());

        dto.setGranulationPercent(entity.getGranulationPercent());
        dto.setSloughPercent(entity.getSloughPercent());
        dto.setNecroticPercent(entity.getNecroticPercent());
        dto.setEpithelialPercent(entity.getEpithelialPercent());

        dto.setValidationStatus(entity.getValidationStatus());
        dto.setValidatedBy(entity.getValidatedBy());
        dto.setValidatedDate(entity.getValidatedDate());
        dto.setValidationNotes(entity.getValidationNotes());

        dto.setFollowUpRequired(entity.getFollowUpRequired());
        dto.setNextAssessmentDate(entity.getNextAssessmentDate());
        dto.setFollowUpReason(entity.getFollowUpReason());
        dto.setTreatmentContinuation(entity.getTreatmentContinuation());
        dto.setFollowUpReminder(entity.getFollowUpReminder());
        dto.setFollowUpStatus(entity.getFollowUpStatus());

        return dto;
    }
}