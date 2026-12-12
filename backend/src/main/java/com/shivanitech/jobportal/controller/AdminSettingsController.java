package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.service.MongoBackupService;
import com.shivanitech.jobportal.service.SystemStateService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.lang.management.ManagementFactory;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/settings")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AdminSettingsController {

    @Autowired
    private SystemStateService systemStateService;

    @Autowired
    private MongoBackupService mongoBackupService;

    @Autowired
    private com.shivanitech.jobportal.service.MongoDatabaseService mongoDatabaseService;

    private boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    @GetMapping("/health")
    public ResponseEntity<?> getHealth(Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Admin access required"));
        }
        boolean dbConnected = mongoDatabaseService.ping();
        Map<String, Object> healthInfo = new HashMap<>();
        healthInfo.put("status", dbConnected ? "UP" : "DEGRADED");
        healthInfo.put("database", dbConnected ? "CONNECTED" : "DISCONNECTED");
        healthInfo.put("databaseType", "MongoDB Atlas (" + mongoDatabaseService.getDatabaseName() + ")");
        healthInfo.put("uptimeMillis", ManagementFactory.getRuntimeMXBean().getUptime());
        healthInfo.put("maintenanceMode", systemStateService.isMaintenanceMode());
        return ResponseEntity.ok(healthInfo);
    }

    @PostMapping("/maintenance")
    public ResponseEntity<?> toggleMaintenance(@RequestBody Map<String, Boolean> request, Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Admin access required"));
        }
        Boolean enabled = request.get("enabled");
        if (enabled != null) {
            systemStateService.setMaintenanceMode(enabled);
        }
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Maintenance mode updated");
        response.put("maintenanceMode", systemStateService.isMaintenanceMode());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/backup-status")
    public ResponseEntity<?> getBackupStatus(Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Admin access required"));
        }
        return ResponseEntity.ok(mongoBackupService.getStatus());
    }

    @PostMapping("/backup-mongodb")
    public ResponseEntity<?> triggerMongoBackup(Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Admin access required"));
        }
        try {
            return ResponseEntity.ok(mongoBackupService.backupAllToMongo());
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
