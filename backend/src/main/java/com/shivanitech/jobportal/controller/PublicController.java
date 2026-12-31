package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.Role;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.repository.JobRepository;
import com.shivanitech.jobportal.repository.UserRepository;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/public")
@CrossOrigin(origins = "*")
public class PublicController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobRepository jobRepository;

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
        List<Job> activeJobs = jobRepository.findActiveJobs();
        Map<String, Integer> activeJobCounts = new HashMap<>();
        for (Job job : activeJobs) {
            if (job.getCompany() != null && !job.getCompany().isBlank()) {
                String k = job.getCompany().trim().toLowerCase(Locale.ROOT);
                activeJobCounts.merge(k, 1, Integer::sum);
            }
        }

        Map<String, Map<String, Object>> companyMap = new LinkedHashMap<>();

        for (User u : userRepository.findAll()) {
            if (u.getRole() == Role.EMPLOYER && Boolean.TRUE.equals(u.getIsApproved())) {
                String companyName = (u.getCompanyName() != null && !u.getCompanyName().isBlank())
                        ? u.getCompanyName().trim()
                        : (u.getName() != null ? u.getName().trim() : "Hiring Partner");
                String key = companyName.toLowerCase(Locale.ROOT);
                companyMap.putIfAbsent(key, toPublicCompany(
                        u.getId(),
                        companyName,
                        u.getName(),
                        u.getCompanyDescription(),
                        u.getLocation(),
                        u.getProfilePicUrl(),
                        activeJobCounts.getOrDefault(key, 0),
                        true
                ));
            }
        }

        // Also surface verified hiring companies that currently have active jobs
        for (Job job : activeJobs) {
            String companyName = job.getCompany() != null ? job.getCompany().trim() : "";
            if (companyName.isEmpty()) continue;
            String key = companyName.toLowerCase(Locale.ROOT);
            if (!companyMap.containsKey(key)) {
                User emp = job.getEmployer();
                companyMap.put(key, toPublicCompany(
                        emp != null ? emp.getId() : job.getId(),
                        companyName,
                        emp != null ? emp.getName() : companyName,
                        emp != null && emp.getCompanyDescription() != null && !emp.getCompanyDescription().isBlank()
                                ? emp.getCompanyDescription()
                                : "Actively hiring for " + (job.getTitle() != null ? job.getTitle() : "open roles") + " on Shivani Technologies.",
                        job.getLocation() != null && !job.getLocation().isBlank()
                                ? job.getLocation()
                                : (emp != null ? emp.getLocation() : "Chennai"),
                        emp != null ? emp.getProfilePicUrl() : null,
                        activeJobCounts.getOrDefault(key, 1),
                        emp == null || Boolean.TRUE.equals(emp.getIsApproved())
                ));
            }
        }

        return ResponseEntity.ok(new ArrayList<>(companyMap.values()));
    }

    private Map<String, Object> toPublicCompany(
            Long id,
            String companyName,
            String name,
            String companyDescription,
            String location,
            String profilePicUrl,
            int activeJobsCount,
            boolean verified
    ) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", id);
        dto.put("companyName", companyName);
        dto.put("name", name);
        dto.put("companyDescription", companyDescription);
        dto.put("location", location);
        dto.put("profilePicUrl", profilePicUrl);
        dto.put("activeJobsCount", activeJobsCount);
        dto.put("verified", verified);
        return dto;
    }
}
