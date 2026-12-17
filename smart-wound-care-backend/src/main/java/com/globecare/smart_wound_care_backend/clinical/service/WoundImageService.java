package com.globecare.smart_wound_care_backend.clinical.service;

import com.globecare.smart_wound_care_backend.clinical.dto.WoundImageDto;
import com.globecare.smart_wound_care_backend.clinical.entity.WoundImage;
import com.globecare.smart_wound_care_backend.clinical.repository.WoundImageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WoundImageService {

    private final WoundImageRepository repository;

    @Value("${app.upload.dir:uploads/wounds/images}")
    private String uploadDir;

    public List<WoundImageDto> getImagesByWoundCaseId(Long woundCaseId) {
        return repository.findByWoundCaseIdAndActiveTrue(woundCaseId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public WoundImageDto uploadImage(Long woundCaseId, String description, String uploadedBy, MultipartFile file) throws IOException {
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        String fileName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
        Path filePath = uploadPath.resolve(fileName);
        Files.copy(file.getInputStream(), filePath);

        WoundImage entity = new WoundImage();
        entity.setWoundCaseId(woundCaseId);
        entity.setImageUrl(fileName);
        entity.setDescription(description);
        entity.setUploadedBy(uploadedBy);

        return mapToDto(repository.save(entity));
    }

    public void deactivateImage(Long id) {
        WoundImage image = repository.findById(id).orElseThrow();
        image.setActive(false);
        repository.save(image);
    }

    public WoundImageDto replaceImage(Long oldImageId, Long woundCaseId, String description, String uploadedBy, MultipartFile file) throws IOException {
        deactivateImage(oldImageId);
        return uploadImage(woundCaseId, description, uploadedBy, file);
    }

    private WoundImageDto mapToDto(WoundImage entity) {
        WoundImageDto dto = new WoundImageDto();
        dto.setId(entity.getId());
        dto.setWoundCaseId(entity.getWoundCaseId());
        dto.setImageUrl("/api/wound-images/file/" + entity.getImageUrl());
        dto.setUploadDate(entity.getUploadDate());
        dto.setUploadedBy(entity.getUploadedBy());
        dto.setDescription(entity.getDescription());
        dto.setActive(entity.getActive());
        return dto;
    }
}