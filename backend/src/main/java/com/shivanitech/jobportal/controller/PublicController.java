package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.model.Role;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.repository.UserRepository;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/public")
@CrossOrigin(origins = "*")
public class PublicController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MongoDatabaseService mongoDatabaseService;

    @GetMapping("/health")
    public ResponseEntity<?> healthCheck() {
        boolean connected = mongoDatabaseService.ping();
        if (connected) {
            return ResponseEntity.ok(Map.of(
                    "status", "UP",
                    "database", "CONNECTED",
                    "databaseName", mongoDatabaseService.getDatabaseName()
            ));
        }
        return ResponseEntity.status(503).body(Map.of(
                "status", "DOWN",
                "database", "DISCONNECTED"
        ));
    }

    @GetMapping("/employers")
    public ResponseEntity<?> getAllEmployers() {
        List<User> employers = userRepository.findAll().stream()
            .filter(u -> u.getRole() == Role.EMPLOYER && u.getIsApproved())
            .collect(Collectors.toList());
        
        return ResponseEntity.ok(employers);
    }
}
