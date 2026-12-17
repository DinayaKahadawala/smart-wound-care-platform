package com.globecare.smart_wound_care_backend.clinical.controller;

import com.globecare.smart_wound_care_backend.clinical.dto.WoundImageDto;
import com.globecare.smart_wound_care_backend.clinical.service.WoundImageService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

@RestController
@RequestMapping("/api/wound-images")
@RequiredArgsConstructor
public class WoundImageController {

    private final WoundImageService service;

    @Value("${app.upload.dir:uploads/wounds/images}")
    private String uploadDir;

    // Wound photos are the most sensitive record in this app — staff can
    // view any case's images; a patient token can only view images for a
    // wound case that belongs to them.
    @PreAuthorize("@patientAccessGuard.ownsWoundCase(authentication, #woundCaseId)")
    @GetMapping("/wound/{woundCaseId}")
    public ResponseEntity<List<WoundImageDto>> getImagesByWoundCaseId(@PathVariable Long woundCaseId) {
        return ResponseEntity.ok(service.getImagesByWoundCaseId(woundCaseId));
    }

    // Wound-care workflow: the nurse is the one physically at the dressing
    // change, so she's the one who takes and uploads the photo — not the
    // doctor, who only reviews it later at validation.
    @PreAuthorize("hasRole('NURSE')")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadImage(
            @RequestParam("woundCaseId") Long woundCaseId,
            @RequestParam("description") String description,
            @RequestParam("uploadedBy") String uploadedBy,
            @RequestParam("file") MultipartFile file) {
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body("File is empty");
            }
            String contentType = file.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                return ResponseEntity.badRequest().body("Invalid file type. Only images are allowed.");
            }
            return ResponseEntity.ok(service.uploadImage(woundCaseId, description, uploadedBy, file));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Could not upload file: " + e.getMessage());
        }
    }

    @PreAuthorize("hasRole('NURSE')")
    @PutMapping(value = "/{id}/replace", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> replaceImage(
            @PathVariable Long id,
            @RequestParam("woundCaseId") Long woundCaseId,
            @RequestParam("description") String description,
            @RequestParam("uploadedBy") String uploadedBy,
            @RequestParam("file") MultipartFile file) {
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body("File is empty");
            }
            String contentType = file.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                return ResponseEntity.badRequest().body("Invalid file type. Only images are allowed.");
            }
            return ResponseEntity.ok(service.replaceImage(id, woundCaseId, description, uploadedBy, file));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Could not replace file: " + e.getMessage());
        }
    }

    @PreAuthorize("hasRole('NURSE')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivateImage(@PathVariable Long id) {
        service.deactivateImage(id);
        return ResponseEntity.ok().build();
    }

    // Serves the raw image file by filename, with no woundCaseId on the
    // path to check ownership against. The Patient Portal doesn't display
    // wound photos today, so there's no legitimate patient use case for
    // this endpoint yet — kept staff-only rather than left open.
    @PreAuthorize("!hasRole('PATIENT')")
    @GetMapping("/file/{filename:.+}")
    public ResponseEntity<Resource> getFile(@PathVariable String filename) {
        try {
            Path file = Paths.get(uploadDir).resolve(filename);
            Resource resource = new UrlResource(file.toUri());
            if (resource.exists() || resource.isReadable()) {
                return ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                        .body(resource);
            } else {
                throw new RuntimeException("Could not read the file!");
            }
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}