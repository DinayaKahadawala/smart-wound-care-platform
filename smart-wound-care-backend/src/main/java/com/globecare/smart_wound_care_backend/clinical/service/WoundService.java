package com.globecare.smart_wound_care_backend.clinical.service;

import com.globecare.smart_wound_care_backend.clinical.dto.WoundDto;
import com.globecare.smart_wound_care_backend.clinical.entity.Wound;
import com.globecare.smart_wound_care_backend.clinical.repository.WoundRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WoundService {
    private final WoundRepository repository;
    private final com.globecare.smart_wound_care_backend.clinical.repository.WoundAssessmentRepository assessmentRepository;
    private final com.globecare.smart_wound_care_backend.clinical.repository.WoundImageRepository imageRepository;

    public List<WoundDto> getAllCases() {
        return repository.findAllByOrderByCreatedDateDesc().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public List<WoundDto> getCasesByPatientId(String patientId) {
        return repository.findByPatientId(patientId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public WoundDto getCaseById(Long id) {
        return repository.findById(id).map(this::mapToDto).orElseThrow();
    }

    public String getNextWoundId() {
        List<Wound> allCases = repository.findAll();
        int maxNum = 0;
        for (Wound wc : allCases) {
            String wid = wc.getWoundId();
            if (wid != null) {
                java.util.regex.Matcher m = java.util.regex.Pattern.compile("\\d+").matcher(wid);
                if (m.find()) {
                    try {
                        int num = Integer.parseInt(m.group());
                        if (num > maxNum) {
                            maxNum = num;
                        }
                    } catch (NumberFormatException ignored) {}
                }
            }
        }
        int nextNum = maxNum + 1;
        String nextId = String.format("W-%03d", nextNum);
        while (repository.existsByWoundId(nextId)) {
            nextNum++;
            nextId = String.format("W-%03d", nextNum);
        }
        return nextId;
    }

    public WoundDto createCase(WoundDto dto) {
        Wound entity = new Wound();
        entity.setPatientId(dto.getPatientId());

        // Ensure Case ID is always a standardized sequential ID number (e.g. W-001, W-013)
        String rawId = (dto.getWoundId() != null) ? dto.getWoundId().trim() : "";
        String baseId;
        if (rawId.isEmpty()) {
            baseId = getNextWoundId();
        } else if (rawId.matches("^\\d+$")) {
            baseId = "W-" + String.format("%03d", Integer.parseInt(rawId));
        } else if (rawId.toUpperCase().matches("^W-\\d+$")) {
            baseId = rawId.toUpperCase();
        } else {
            baseId = getNextWoundId();
        }

        String uniqueId = baseId;
        int counter = 2;
        while (repository.existsByWoundId(uniqueId)) {
            uniqueId = baseId + "-" + counter;
            counter++;
        }
        entity.setWoundId(uniqueId);

        entity.setWoundLocation(dto.getWoundLocation() != null && !dto.getWoundLocation().trim().isEmpty()
                ? dto.getWoundLocation().trim()
                : "General / Unspecified");
        entity.setWoundType(dto.getWoundType() != null && !dto.getWoundType().trim().isEmpty()
                ? dto.getWoundType().trim()
                : "General Wound");
        entity.setStatus(dto.getStatus() != null ? dto.getStatus() : "New");
        return mapToDto(repository.save(entity));
    }

    public WoundDto updateCase(Long id, WoundDto dto) {
        Wound entity = repository.findById(id).orElseThrow();
        if (dto.getWoundId() != null && !dto.getWoundId().trim().isEmpty()) {
            String cleanId = dto.getWoundId().trim();
            if (cleanId.matches("^\\d+$")) {
                cleanId = "W-" + String.format("%03d", Integer.parseInt(cleanId));
            }
            entity.setWoundId(cleanId);
        }
        if (dto.getWoundLocation() != null) entity.setWoundLocation(dto.getWoundLocation());
        if (dto.getWoundType() != null) entity.setWoundType(dto.getWoundType());
        if (dto.getStatus() != null) {
            entity.setStatus(dto.getStatus());
            if ("Archived".equalsIgnoreCase(dto.getStatus()) || "Healed".equalsIgnoreCase(dto.getStatus()) || "CLOSED".equalsIgnoreCase(dto.getStatus())) {
                entity.setClosedDate(LocalDateTime.now());
            } else {
                entity.setClosedDate(null); // Clear closed date if it's moved back to active
            }
        }
        return mapToDto(repository.save(entity));
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteCase(Long id) {
        Wound entity = repository.findById(id).orElseThrow();

        // Delete all dependent entities to prevent orphans
        imageRepository.deleteAll(imageRepository.findByWoundCaseId(id));

        var assessments = assessmentRepository.findByWoundCaseIdOrderByAssessmentDateAsc(id);
        assessmentRepository.deleteAll(assessments);

        // Finally, delete the case
        repository.delete(entity);
    }

    private WoundDto mapToDto(Wound entity) {
        WoundDto dto = new WoundDto();
        dto.setId(entity.getId());
        dto.setPatientId(entity.getPatientId());
        dto.setWoundId(entity.getWoundId());
        dto.setWoundLocation(entity.getWoundLocation());
        dto.setWoundType(entity.getWoundType());
        dto.setStatus(entity.getStatus());
        dto.setCreatedDate(entity.getCreatedDate());
        dto.setClosedDate(entity.getClosedDate());
        return dto;
    }
}