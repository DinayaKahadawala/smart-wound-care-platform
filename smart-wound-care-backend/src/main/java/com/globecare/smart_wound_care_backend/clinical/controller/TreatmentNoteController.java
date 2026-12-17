package com.globecare.smart_wound_care_backend.clinical.controller;

import com.globecare.smart_wound_care_backend.clinical.dto.TreatmentNoteDto;
import com.globecare.smart_wound_care_backend.clinical.service.TreatmentNoteService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/treatments")
@RequiredArgsConstructor
public class TreatmentNoteController {

    private final TreatmentNoteService service;

    @GetMapping("/assessment/{assessmentId}")
    public ResponseEntity<List<TreatmentNoteDto>> getNotesByAssessmentId(@PathVariable Long assessmentId) {
        return ResponseEntity.ok(service.getNotesByAssessmentId(assessmentId));
    }

    @PostMapping
    public ResponseEntity<TreatmentNoteDto> createNote(@RequestBody TreatmentNoteDto dto) {
        return ResponseEntity.ok(service.createNote(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TreatmentNoteDto> updateNote(@PathVariable Long id, @RequestBody TreatmentNoteDto dto) {
        return ResponseEntity.ok(service.updateNote(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNote(@PathVariable Long id) {
        service.deleteNote(id);
        return ResponseEntity.ok().build();
    }
}