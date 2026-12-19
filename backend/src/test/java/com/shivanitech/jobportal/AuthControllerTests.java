package com.shivanitech.jobportal;

import com.shivanitech.jobportal.controller.AuthController;
import com.shivanitech.jobportal.model.Role;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.payload.JwtResponse;
import com.shivanitech.jobportal.payload.LoginRequest;
import com.shivanitech.jobportal.payload.SignupRequest;
import com.shivanitech.jobportal.repository.UserRepository;
import com.shivanitech.jobportal.security.CustomUserDetails;
import com.shivanitech.jobportal.security.JwtUtils;
import com.shivanitech.jobportal.service.AppNotificationService;
import com.shivanitech.jobportal.service.EmailService;
import com.shivanitech.jobportal.service.FileStorageService;
import com.shivanitech.jobportal.service.SystemStateService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthControllerTests {

    @Mock
    AuthenticationManager authenticationManager;

    @Mock
    UserRepository userRepository;

    @Mock
    PasswordEncoder encoder;

    @Mock
    JwtUtils jwtUtils;

    @Mock
    SystemStateService systemStateService;

    @Mock
    EmailService emailService;

    @Mock
    FileStorageService fileStorageService;

    @Mock
    AppNotificationService appNotificationService;

    @InjectMocks
    AuthController authController;

    @Test
    void checkEmailAvailabilityDetectsInvalidDuplicateAndFreeEmails() {
        ResponseEntity<?> invalid = authController.checkEmailAvailability("not-an-email");
        assertEquals(400, invalid.getStatusCode().value());

        when(userRepository.findFirstByEmailIgnoreCase("taken@example.com"))
                .thenReturn(Optional.of(new User()));
        ResponseEntity<?> taken = authController.checkEmailAvailability(" Taken@Example.com ");
        assertEquals(200, taken.getStatusCode().value());
        Map<?, ?> takenBody = (Map<?, ?>) taken.getBody();
        assertNotNull(takenBody);
        assertEquals(false, takenBody.get("available"));
        assertEquals(true, takenBody.get("exists"));

        when(userRepository.findFirstByEmailIgnoreCase("fresh@example.com"))
                .thenReturn(Optional.empty());
        ResponseEntity<?> fresh = authController.checkEmailAvailability("fresh@example.com");
        assertEquals(200, fresh.getStatusCode().value());
        Map<?, ?> freshBody = (Map<?, ?>) fresh.getBody();
        assertNotNull(freshBody);
        assertEquals(true, freshBody.get("available"));
    }

    @Test
    void registerUserRejectsDuplicateEmailAndStoresSeekerProfileInDb() {
        when(systemStateService.isMaintenanceMode()).thenReturn(false);

        SignupRequest badEmail = new SignupRequest();
        badEmail.setName("Pravin");
        badEmail.setEmail("bad@domain");
        badEmail.setPassword("Pass@123");
        ResponseEntity<?> badRes = authController.registerUser(badEmail);
        assertEquals(400, badRes.getStatusCode().value());

        when(userRepository.findFirstByEmailIgnoreCase("existing@example.com"))
                .thenReturn(Optional.of(new User()));
        SignupRequest duplicate = new SignupRequest();
        duplicate.setName("Pravin");
        duplicate.setEmail("existing@example.com");
        duplicate.setPassword("Pass@123");
        ResponseEntity<?> dupRes = authController.registerUser(duplicate);
        assertEquals(409, dupRes.getStatusCode().value());
        assertTrue(String.valueOf(dupRes.getBody()).contains("already registered"));

        when(userRepository.findFirstByEmailIgnoreCase("newseeker@example.com"))
                .thenReturn(Optional.empty());
        when(encoder.encode("Pass@123")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        SignupRequest valid = new SignupRequest();
        valid.setName("  Pravin Kumar  ");
        valid.setEmail("NewSeeker@Example.com");
        valid.setPassword("Pass@123");
        valid.setPhoneNo("+91 9876543210");
        valid.setRole("SEEKER");
        valid.setLocation("  Chennai, Tamil Nadu ");
        valid.setProfilePicUrl("/uploads/profiles/pic.jpg");
        valid.setResumeUrl("/uploads/resumes/cv.pdf");

        ResponseEntity<?> okRes = authController.registerUser(valid);
        assertEquals(200, okRes.getStatusCode().value());

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertEquals("Pravin Kumar", saved.getName());
        assertEquals("newseeker@example.com", saved.getEmail());
        assertEquals(Role.SEEKER, saved.getRole());
        assertEquals("+91 9876543210", saved.getPhoneNo());
        assertEquals("Chennai, Tamil Nadu", saved.getLocation());
        assertEquals("/uploads/profiles/pic.jpg", saved.getProfilePicUrl());
        assertEquals("/uploads/resumes/cv.pdf", saved.getResumeUrl());
        assertEquals(Boolean.TRUE, saved.getIsApproved());
        assertEquals("APPROVED", saved.getStatus());
        verify(appNotificationService).notifyWelcomeUser(saved);
        verify(appNotificationService).notifyAdminsNewUser(saved);
    }

    @Test
    void signupUploadEndpointsSaveProfilePicAndResume() throws IOException {
        when(systemStateService.isMaintenanceMode()).thenReturn(false);
        MockMultipartFile pic = new MockMultipartFile("file", "avatar.png", "image/png", new byte[]{1, 2});
        MockMultipartFile cv = new MockMultipartFile("file", "resume.pdf", "application/pdf", new byte[]{3, 4});
        when(fileStorageService.saveProfilePic(pic)).thenReturn("/uploads/profiles/profile_1.png");
        when(fileStorageService.saveResume(cv)).thenReturn("/uploads/resumes/resume_1.pdf");

        ResponseEntity<?> picRes = authController.uploadSignupProfilePic(pic);
        ResponseEntity<?> cvRes = authController.uploadSignupResume(cv);

        assertEquals(200, picRes.getStatusCode().value());
        assertEquals("/uploads/profiles/profile_1.png", ((Map<?, ?>) picRes.getBody()).get("url"));
        assertEquals(200, cvRes.getStatusCode().value());
        assertEquals("/uploads/resumes/resume_1.pdf", ((Map<?, ?>) cvRes.getBody()).get("url"));
    }

    @Test
    void adminAccountCanLoginAcrossAllRolesWhileEmployerCannotLoginAsSeeker() {
        when(systemStateService.isMaintenanceMode()).thenReturn(false);

        User adminUser = new User();
        adminUser.setId(1L);
        adminUser.setEmail("pravin007ptk@gmail.com");
        adminUser.setName("Pravinkumar");
        adminUser.setPassword("encoded");
        adminUser.setRole(Role.ADMIN);

        CustomUserDetails adminDetails = new CustomUserDetails(adminUser);
        Authentication adminAuth = new UsernamePasswordAuthenticationToken(
                adminDetails, null, adminDetails.getAuthorities()
        );
        when(userRepository.findFirstByEmailIgnoreCase("pravin007ptk@gmail.com"))
                .thenReturn(Optional.of(adminUser));
        when(authenticationManager.authenticate(any())).thenReturn(adminAuth);
        when(jwtUtils.generateJwtToken(adminAuth)).thenReturn("admin-jwt");

        for (String role : List.of("SEEKER", "EMPLOYER", "ADMIN")) {
            LoginRequest req = new LoginRequest();
            req.setEmail("pravin007ptk@gmail.com");
            req.setPassword("Pravin007@");
            req.setRequestedRole(role);

            ResponseEntity<?> res = authController.authenticateUser(req);
            assertEquals(200, res.getStatusCode().value());
            JwtResponse jwtBody = (JwtResponse) res.getBody();
            assertNotNull(jwtBody);
            assertEquals("ADMIN", jwtBody.getRole());
            assertTrue(jwtBody.getAllowedRoles().containsAll(List.of("ADMIN", "SEEKER", "EMPLOYER")));
        }

        User employerUser = new User();
        employerUser.setId(2L);
        employerUser.setEmail("hr@company.com");
        employerUser.setPassword("encoded");
        employerUser.setRole(Role.EMPLOYER);
        employerUser.setIsApproved(true);
        employerUser.setStatus("APPROVED");

        CustomUserDetails empDetails = new CustomUserDetails(employerUser);
        Authentication empAuth = new UsernamePasswordAuthenticationToken(
                empDetails, null, empDetails.getAuthorities()
        );
        when(authenticationManager.authenticate(any())).thenReturn(empAuth);

        LoginRequest blockedReq = new LoginRequest();
        blockedReq.setEmail("hr@company.com");
        blockedReq.setPassword("Pass@123");
        blockedReq.setRequestedRole("SEEKER");

        ResponseEntity<?> blockedRes = authController.authenticateUser(blockedReq);
        assertEquals(403, blockedRes.getStatusCode().value());
    }
}
