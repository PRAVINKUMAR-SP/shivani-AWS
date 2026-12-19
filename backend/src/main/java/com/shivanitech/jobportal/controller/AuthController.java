package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.model.Role;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.payload.JwtResponse;
import com.shivanitech.jobportal.payload.LoginRequest;
import com.shivanitech.jobportal.payload.SignupRequest;
import com.shivanitech.jobportal.repository.UserRepository;
import com.shivanitech.jobportal.security.CustomUserDetails;
import com.shivanitech.jobportal.security.JwtUtils;
import com.shivanitech.jobportal.service.SystemStateService;
import com.shivanitech.jobportal.service.AppNotificationService;
import com.shivanitech.jobportal.service.EmailService;
import com.shivanitech.jobportal.service.FileStorageService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Pattern;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$");

    private List<String> resolveAllowedRoles(Role role) {
        if (role == Role.ADMIN) {
            return List.of("ADMIN", "SEEKER", "EMPLOYER");
        }
        return role != null ? List.of(role.name()) : List.of("SEEKER");
    }

    private String normalizeEmail(String rawEmail) {
        return rawEmail == null ? "" : rawEmail.trim().toLowerCase(Locale.ROOT);
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    @Autowired
    AuthenticationManager authenticationManager;

    @Autowired
    UserRepository userRepository;

    @Autowired
    PasswordEncoder encoder;

    @Autowired
    JwtUtils jwtUtils;

    @Autowired
    SystemStateService systemStateService;

    @Autowired
    EmailService emailService;

    @Autowired
    FileStorageService fileStorageService;

    @Autowired(required = false)
    AppNotificationService appNotificationService;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest loginRequest) {
        String email = normalizeEmail(loginRequest != null ? loginRequest.getEmail() : null);
        String password = loginRequest != null ? loginRequest.getPassword() : null;

        if (email.isEmpty() || password == null || password.isEmpty()) {
            return ResponseEntity.badRequest().body("Email and password are required.");
        }

        if (systemStateService.isMaintenanceMode()) {
            User user = userRepository.findFirstByEmailIgnoreCase(email).orElse(null);
            if (user == null || user.getRole() != Role.ADMIN) {
                return ResponseEntity.status(503).body("System is currently under maintenance. Only administrators can log in.");
            }
        }

        // Auto-promote pravin007ptk@gmail.com to ADMIN (which has full ADMIN, SEEKER & EMPLOYER access)
        if (email.equalsIgnoreCase("pravin007ptk@gmail.com")) {
            User user = userRepository.findFirstByEmailIgnoreCase("pravin007ptk@gmail.com").orElse(null);
            if (user != null && user.getRole() != Role.ADMIN) {
                user.setRole(Role.ADMIN);
                userRepository.save(user);
            }
        }

        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, password));
        } catch (AuthenticationException e) {
            return ResponseEntity.status(401).body("Invalid email or password.");
        }

        SecurityContextHolder.getContext().setAuthentication(authentication);
        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        User loggedInUser = userDetails.getUser();

        if (loggedInUser.getRole() == Role.EMPLOYER) {
            if ("REJECTED".equalsIgnoreCase(loggedInUser.getStatus())) {
                return ResponseEntity.status(403).body("Employer account registration was rejected by admin.");
            }
            if (Boolean.FALSE.equals(loggedInUser.getIsApproved())) {
                return ResponseEntity.status(403).body("Employer account pending admin approval.");
            }
        }

        String requestedRole = loginRequest != null && loginRequest.getRequestedRole() != null
                ? loginRequest.getRequestedRole().trim().toUpperCase(Locale.ROOT)
                : "";
        if (!requestedRole.isEmpty()
                && loggedInUser.getRole() != Role.ADMIN
                && !loggedInUser.getRole().name().equals(requestedRole)) {
            return ResponseEntity.status(403).body(
                    "This account is registered as " + loggedInUser.getRole().name()
                            + ". Please sign in with an eligible account."
            );
        }

        String jwt = jwtUtils.generateJwtToken(authentication);

        // Ensure we fetch the potentially updated role
        String roleStr = loggedInUser.getRole().name();
        if (email.equalsIgnoreCase("pravin007ptk@gmail.com")) {
            roleStr = "ADMIN";
        }
        List<String> allowedRoles = "ADMIN".equals(roleStr)
                ? List.of("ADMIN", "SEEKER", "EMPLOYER")
                : resolveAllowedRoles(loggedInUser.getRole());

        return ResponseEntity.ok(new JwtResponse(jwt,
                loggedInUser.getId(),
                loggedInUser.getEmail(),
                loggedInUser.getName(),
                roleStr,
                loggedInUser.getCompanyName(),
                allowedRoles));
    }

    @GetMapping("/check-email")
    public ResponseEntity<?> checkEmailAvailability(@RequestParam("email") String rawEmail) {
        String email = normalizeEmail(rawEmail);
        if (email.isEmpty() || !EMAIL_PATTERN.matcher(email).matches()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "valid", false,
                    "available", false,
                    "exists", false,
                    "message", "Please enter a valid email address."
            ));
        }

        boolean exists = userRepository.findFirstByEmailIgnoreCase(email).isPresent();
        if (exists) {
            return ResponseEntity.ok(Map.of(
                    "valid", true,
                    "available", false,
                    "exists", true,
                    "message", "This email is already registered! Please sign in or use a different email."
            ));
        }

        return ResponseEntity.ok(Map.of(
                "valid", true,
                "available", true,
                "exists", false,
                "message", "Email is available."
        ));
    }

    @PostMapping("/upload-profile-pic")
    public ResponseEntity<?> uploadSignupProfilePic(@RequestParam("file") MultipartFile file) {
        if (systemStateService.isMaintenanceMode()) {
            return ResponseEntity.status(503).body("Error: System is currently under maintenance.");
        }
        try {
            String fileUrl = fileStorageService.saveProfilePic(file);
            return ResponseEntity.ok(Map.of("url", fileUrl));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body("Failed to upload profile photo.");
        }
    }

    @PostMapping("/upload-resume")
    public ResponseEntity<?> uploadSignupResume(@RequestParam("file") MultipartFile file) {
        if (systemStateService.isMaintenanceMode()) {
            return ResponseEntity.status(503).body("Error: System is currently under maintenance.");
        }
        try {
            String fileUrl = fileStorageService.saveResume(file);
            return ResponseEntity.ok(Map.of("url", fileUrl));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body("Failed to upload resume.");
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody SignupRequest signUpRequest) {
        if (systemStateService.isMaintenanceMode()) {
            return ResponseEntity.status(503).body("Error: System is currently under maintenance. Registration is temporarily disabled.");
        }

        String email = normalizeEmail(signUpRequest != null ? signUpRequest.getEmail() : null);
        String name = signUpRequest != null && signUpRequest.getName() != null ? signUpRequest.getName().trim() : "";
        String password = signUpRequest != null ? signUpRequest.getPassword() : null;
        String phoneNo = signUpRequest != null && signUpRequest.getPhoneNo() != null ? signUpRequest.getPhoneNo().trim() : "";
        String companyName = signUpRequest != null && signUpRequest.getCompanyName() != null ? signUpRequest.getCompanyName().trim() : "";

        if (name.length() < 2) {
            return ResponseEntity.badRequest().body("Please enter your full name (at least 2 characters).");
        }
        if (email.isEmpty() || !EMAIL_PATTERN.matcher(email).matches()) {
            return ResponseEntity.badRequest().body("Please enter a valid email address.");
        }
        if (password == null || password.length() < 6) {
            return ResponseEntity.badRequest().body("Password must be at least 6 characters.");
        }

        if (userRepository.findFirstByEmailIgnoreCase(email).isPresent()) {
            return ResponseEntity.status(409).body("This email is already registered! Please sign in or use another email.");
        }

        // Create new user's account
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(encoder.encode(password));
        user.setPhoneNo(phoneNo);
        user.setLocation(trimOrNull(signUpRequest != null ? signUpRequest.getLocation() : null));
        user.setProfilePicUrl(trimOrNull(signUpRequest != null ? signUpRequest.getProfilePicUrl() : null));
        user.setResumeUrl(trimOrNull(signUpRequest != null ? signUpRequest.getResumeUrl() : null));
        user.setSkills(trimOrNull(signUpRequest != null ? signUpRequest.getSkills() : null));
        user.setJobRole(trimOrNull(signUpRequest != null ? signUpRequest.getJobRole() : null));

        if (email.equalsIgnoreCase("pravin007ptk@gmail.com")) {
            user.setRole(Role.ADMIN);
            user.setIsApproved(true);
            user.setStatus("APPROVED");
        } else {
            String strRole = signUpRequest.getRole();
            if ("EMPLOYER".equalsIgnoreCase(strRole)) {
                if (companyName.isEmpty()) {
                    return ResponseEntity.badRequest().body("Company name is required for employer registration.");
                }
                user.setRole(Role.EMPLOYER);
                user.setCompanyName(companyName);
                user.setIsApproved(false);
                user.setStatus("PENDING");
            } else {
                user.setRole(Role.SEEKER);
                user.setIsApproved(true);
                user.setStatus("APPROVED");
            }
        }

        userRepository.save(user);

        if (appNotificationService != null) {
            appNotificationService.notifyWelcomeUser(user);
            appNotificationService.notifyAdminsNewUser(user);
        }

        final String recipientEmail = user.getEmail();
        final String recipientName = user.getName();
        CompletableFuture.runAsync(() -> {
            try {
                emailService.sendRegistrationSuccessEmail(recipientEmail, recipientName);
            } catch (Exception e) {
                System.err.println("Failed to send welcome email: " + e.getMessage());
            }
        });

        return ResponseEntity.ok("User registered successfully!");
    }

    @PostMapping("/google")
    public ResponseEntity<?> authenticateGoogleUser(@RequestBody com.shivanitech.jobportal.payload.GoogleLoginRequest request) {
        if (systemStateService.isMaintenanceMode()) {
            return ResponseEntity.status(503).body("System is currently under maintenance.");
        }

        if (request == null || request.getToken() == null || request.getToken().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Google access token is missing.");
        }

        try {
            org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.setBearerAuth(request.getToken());
            org.springframework.http.HttpEntity<String> entity = new org.springframework.http.HttpEntity<>("parameters", headers);

            ResponseEntity<java.util.Map> response = restTemplate.exchange(
                    "https://www.googleapis.com/oauth2/v3/userinfo",
                    org.springframework.http.HttpMethod.GET,
                    entity,
                    java.util.Map.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                java.util.Map<String, Object> userInfo = response.getBody();
                String email = normalizeEmail((String) userInfo.get("email"));
                String googleName = (String) userInfo.get("name");

                if (email.isEmpty()) {
                    return ResponseEntity.badRequest().body("Email not found from Google.");
                }

                User user = userRepository.findFirstByEmailIgnoreCase(email).orElse(null);

                // Auto-promote admin email if it already exists as another role
                if (email.equalsIgnoreCase("pravin007ptk@gmail.com") && user != null && user.getRole() != Role.ADMIN) {
                    user.setRole(Role.ADMIN);
                    user.setIsApproved(true);
                    userRepository.save(user);
                }

                boolean isNewUser = false;

                if (user == null) {
                    if (request.getPhoneNo() == null || request.getPhoneNo().trim().isEmpty()) {
                        java.util.Map<String, String> responseBody = new java.util.HashMap<>();
                        responseBody.put("requireDetails", "true");
                        responseBody.put("email", email);
                        responseBody.put("name", googleName != null ? googleName : email.split("@")[0]);
                        return ResponseEntity.ok(responseBody);
                    }

                    String chosenName = request.getName() != null && !request.getName().trim().isEmpty()
                            ? request.getName().trim()
                            : (googleName != null ? googleName : email.split("@")[0]);

                    user = new User();
                    user.setEmail(email);
                    user.setName(chosenName);
                    user.setPhoneNo(request.getPhoneNo().trim());
                    user.setPassword(encoder.encode(java.util.UUID.randomUUID().toString()));

                    if (email.equalsIgnoreCase("pravin007ptk@gmail.com")) {
                        user.setRole(Role.ADMIN);
                        user.setIsApproved(true);
                        user.setStatus("APPROVED");
                    } else if ("EMPLOYER".equalsIgnoreCase(request.getRole())) {
                        String compName = request.getCompanyName() != null ? request.getCompanyName().trim() : "";
                        if (compName.isEmpty()) {
                            return ResponseEntity.badRequest().body("Company name is required for employer registration.");
                        }
                        user.setRole(Role.EMPLOYER);
                        user.setIsApproved(false);
                        user.setStatus("PENDING");
                        user.setCompanyName(compName);
                    } else {
                        user.setRole(Role.SEEKER);
                        user.setIsApproved(true);
                        user.setStatus("APPROVED");
                    }
                    userRepository.save(user);
                    isNewUser = true;

                    if (appNotificationService != null) {
                        appNotificationService.notifyWelcomeUser(user);
                        appNotificationService.notifyAdminsNewUser(user);
                    }

                    final String recipientEmail = user.getEmail();
                    final String recipientName = user.getName();
                    CompletableFuture.runAsync(() -> {
                        try {
                            emailService.sendRegistrationSuccessEmail(recipientEmail, recipientName);
                        } catch (Exception e) {
                            System.err.println("Failed to send welcome email for Google user: " + e.getMessage());
                        }
                    });
                }

                if (user.getRole() == Role.EMPLOYER) {
                    if (isNewUser && Boolean.FALSE.equals(user.getIsApproved())) {
                        java.util.Map<String, String> pendingBody = new java.util.HashMap<>();
                        pendingBody.put("pendingApproval", "true");
                        pendingBody.put("role", "EMPLOYER");
                        pendingBody.put("message", "Company registered! Your employer account is pending admin approval.");
                        return ResponseEntity.ok(pendingBody);
                    }
                    if ("REJECTED".equalsIgnoreCase(user.getStatus())) {
                        return ResponseEntity.status(403).body("Employer account registration was rejected by admin.");
                    }
                    if (Boolean.FALSE.equals(user.getIsApproved())) {
                        return ResponseEntity.status(403).body("Employer account pending admin approval.");
                    }
                }

                CustomUserDetails userDetails = new CustomUserDetails(user);
                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
                SecurityContextHolder.getContext().setAuthentication(authentication);

                String jwt = jwtUtils.generateJwtToken(authentication);

                return ResponseEntity.ok(new JwtResponse(jwt,
                        user.getId(),
                        user.getEmail(),
                        user.getName(),
                        user.getRole().name(),
                        user.getCompanyName()));

            } else {
                return ResponseEntity.badRequest().body("Invalid Google token.");
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Authentication with Google failed.");
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> body, HttpServletRequest httpRequest) {
        String email = normalizeEmail(body != null ? body.get("email") : null);
        if (email.isEmpty()) {
            return ResponseEntity.badRequest().body("Please enter your email address.");
        }

        User user = userRepository.findFirstByEmailIgnoreCase(email).orElse(null);
        if (user != null) {
            String origin = httpRequest.getHeader("Origin");
            String baseUrl = (origin != null && !origin.isBlank()) ? origin.replaceAll("/+$", "") : "https://shivanitech.in";
            String resetToken = jwtUtils.generatePasswordResetToken(user.getEmail());
            String resetLink = baseUrl + "/reset-password?token=" + resetToken;

            final String targetEmail = user.getEmail();
            CompletableFuture.runAsync(() -> {
                try {
                    emailService.sendForgotPasswordEmail(targetEmail, resetLink);
                } catch (Exception e) {
                    System.err.println("Failed to send password reset email: " + e.getMessage());
                }
            });
        }

        return ResponseEntity.ok("If an account exists with that email, a password reset link has been sent.");
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> body) {
        String token = body != null ? body.get("token") : null;
        String newPassword = body != null ? body.get("password") : null;

        if (token == null || token.trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Invalid or missing reset token.");
        }
        if (newPassword == null || newPassword.length() < 6) {
            return ResponseEntity.badRequest().body("Password must be at least 6 characters.");
        }

        String email = jwtUtils.validatePasswordResetTokenAndGetEmail(token.trim());
        if (email == null) {
            return ResponseEntity.badRequest().body("This password reset link is invalid or has expired.");
        }

        User user = userRepository.findFirstByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            return ResponseEntity.badRequest().body("User account not found.");
        }

        user.setPassword(encoder.encode(newPassword));
        userRepository.save(user);

        return ResponseEntity.ok("Password updated successfully! You can now sign in.");
    }
}
