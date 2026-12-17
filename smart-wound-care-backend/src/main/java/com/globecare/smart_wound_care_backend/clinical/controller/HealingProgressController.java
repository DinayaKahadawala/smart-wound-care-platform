package com.globecare.smart_wound_care_backend.clinical.controller;

import com.globecare.smart_wound_care_backend.clinical.dto.HealingProgressDto;
import com.globecare.smart_wound_care_backend.clinical.service.HealingProgressService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/healing-progress")
@RequiredArgsConstructor
public class HealingProgressController {
    private final HealingProgressService service;

    @GetMapping("/wound/{woundCaseId}")
    public ResponseEntity<HealingProgressDto> getHealingProgress(@PathVariable Long woundCaseId) {
        return ResponseEntity.ok(service.getHealingProgress(woundCaseId));
    }
}