package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.model.TestResult;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.repository.TestResultRepository;
import com.shivanitech.jobportal.repository.UserRepository;
import com.shivanitech.jobportal.service.AppNotificationService;
import com.shivanitech.jobportal.service.EmailService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.*;

@RestController
@RequestMapping("/api/test")
@CrossOrigin(origins = "*")
public class TestResultController {

    @Autowired
    private TestResultRepository testResultRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailService emailService;

    @Autowired(required = false)
    private AppNotificationService appNotificationService;

    @PostMapping("/submit")
    public ResponseEntity<?> submitResult(@RequestBody Map<String, Object> payload, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        Optional<User> userOpt = userRepository.findByEmail(principal.getName());
        if (!userOpt.isPresent()) return ResponseEntity.badRequest().body("User not found");
        
        TestResult result = new TestResult();
        result.setUser(userOpt.get());
        result.setScore(Integer.parseInt(payload.get("score").toString()));
        result.setTotalQuestions(Integer.parseInt(payload.get("totalQuestions").toString()));
        if(payload.containsKey("testTitle")) result.setTestTitle(payload.get("testTitle").toString());
        TestResult savedResult = testResultRepository.save(result);

        if (appNotificationService != null) {
            appNotificationService.notifyTestCompleted(userOpt.get(), savedResult);
        }

        try {
            String scoreText = payload.get("score") + "/" + payload.get("totalQuestions");
            String title = payload.containsKey("testTitle") ? payload.get("testTitle").toString() : "Technical Assessment";
            emailService.sendTestCompletedEmail(userOpt.get().getEmail(), title, scoreText);
        } catch (Exception e) {
            System.err.println("Failed to send test completed email: " + e.getMessage());
        }
        
        return ResponseEntity.ok("Result saved successfully");
    }

    @GetMapping("/results")
    public ResponseEntity<?> getAllResults() {
        List<Map<String, Object>> resultList = new ArrayList<>();
        List<TestResult> results = testResultRepository.findAll();
        
        for (TestResult r : results) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", r.getId());
            map.put("score", r.getScore());
            map.put("totalQuestions", r.getTotalQuestions());
            map.put("testTitle", r.getTestTitle());
            map.put("completedAt", r.getCompletedAt());
            if (r.getUser() != null) {
                map.put("name", r.getUser().getName());
                map.put("email", r.getUser().getEmail());
                map.put("phoneNo", r.getUser().getPhoneNo());
            }
            resultList.add(map);
        }
        
        return ResponseEntity.ok(resultList);
    }

    @GetMapping("/status")
    public ResponseEntity<?> getTestStatus(Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body(Collections.singletonMap("completed", false));
        
        Optional<User> userOpt = userRepository.findByEmail(principal.getName());
        if (!userOpt.isPresent()) return ResponseEntity.badRequest().body(Collections.singletonMap("completed", false));
        
        boolean hasCompleted = testResultRepository.existsByUserId(userOpt.get().getId());
        return ResponseEntity.ok(Collections.singletonMap("completed", hasCompleted));
    }
}
