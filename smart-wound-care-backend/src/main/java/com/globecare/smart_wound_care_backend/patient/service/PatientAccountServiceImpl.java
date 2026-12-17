package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.ActivateAccountRequest;
import com.globecare.smart_wound_care_backend.patient.dto.ChangePasswordRequest;
import com.globecare.smart_wound_care_backend.patient.dto.PatientLoginRequest;
import com.globecare.smart_wound_care_backend.patient.dto.PatientLoginResponse;
import com.globecare.smart_wound_care_backend.common.security.JwtService;
import com.globecare.smart_wound_care_backend.patient.entity.PatientAccount;
import com.globecare.smart_wound_care_backend.patient.repository.PatientAccountRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Random;

@Service
public class PatientAccountServiceImpl implements PatientAccountService {

    @Autowired
    private PatientAccountRepository patientAccountRepository;

    @Autowired
    private JwtService jwtService;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Override
    public String createAccountForNewPatient(String patientId) {
        String code = generateTempCode();

        PatientAccount account = new PatientAccount();
        account.setPatientId(patientId);
        account.setTempCode(code);
        account.setIsActivated(false);
        account.setCreatedAt(LocalDateTime.now());

        patientAccountRepository.save(account);
        return code;
    }

    @Override
    public PatientLoginResponse activateAccount(ActivateAccountRequest request) {
        PatientAccount account = patientAccountRepository.findByPatientId(request.getPatientId())
                .orElseThrow(() -> new RuntimeException("No account found for this Patient ID"));

        if (Boolean.TRUE.equals(account.getIsActivated())) {
            throw new RuntimeException("This account is already activated. Please log in instead.");
        }

        if (!account.getTempCode().equals(request.getTempCode().trim())) {
            throw new RuntimeException("Invalid access code");
        }

        if (patientAccountRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("This username is already taken");
        }

        account.setUsername(request.getUsername());
        account.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        account.setIsActivated(true);
        account.setActivatedAt(LocalDateTime.now());

        patientAccountRepository.save(account);

        PatientLoginResponse response = new PatientLoginResponse();
        response.setPatientId(account.getPatientId());
        response.setUsername(account.getUsername());
        response.setToken(jwtService.generatePatientToken(account.getPatientId(), account.getUsername()));
        return response;
    }

    @Override
    public PatientLoginResponse login(PatientLoginRequest request) {
        PatientAccount account = patientAccountRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Invalid username or password"));

        if (!Boolean.TRUE.equals(account.getIsActivated())) {
            throw new RuntimeException("Account not yet activated");
        }

        if (!passwordEncoder.matches(request.getPassword(), account.getPasswordHash())) {
            throw new RuntimeException("Invalid username or password");
        }

        PatientLoginResponse response = new PatientLoginResponse();
        response.setPatientId(account.getPatientId());
        response.setUsername(account.getUsername());
        response.setToken(jwtService.generatePatientToken(account.getPatientId(), account.getUsername()));
        return response;
    }

    private String generateTempCode() {
        Random random = new Random();
        int code = 100000 + random.nextInt(900000);
        return String.valueOf(code);
    }

    @Override
    public void changePassword(ChangePasswordRequest request) {
        PatientAccount account = patientAccountRepository.findByPatientId(request.getPatientId())
                .orElseThrow(() -> new RuntimeException("Account not found"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), account.getPasswordHash())) {
            throw new RuntimeException("Current password is incorrect");
        }

        account.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        patientAccountRepository.save(account);
    }
}