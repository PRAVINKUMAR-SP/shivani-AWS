package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.payload.ProfileUpdateRequest;
import com.shivanitech.jobportal.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        User user = userRepository.findFirstByEmailIgnoreCase(principal.getName()).orElse(null);
        if (user == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(user);
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody ProfileUpdateRequest request, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        User user = userRepository.findFirstByEmailIgnoreCase(principal.getName()).orElse(null);
        if (user == null) return ResponseEntity.notFound().build();

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            user.setName(request.getName().trim());
        }
        if (request.getPhoneNo() != null) user.setPhoneNo(request.getPhoneNo().trim());
        if (request.getResumeUrl() != null) user.setResumeUrl(request.getResumeUrl().trim());
        if (request.getProfilePicUrl() != null) user.setProfilePicUrl(request.getProfilePicUrl().trim());
        if (request.getCompanyName() != null) user.setCompanyName(request.getCompanyName().trim());
        if (request.getCompanyDescription() != null) user.setCompanyDescription(request.getCompanyDescription().trim());
        if (request.getSkills() != null) user.setSkills(request.getSkills().trim());
        if (request.getJobRole() != null) user.setJobRole(request.getJobRole().trim());
        if (request.getLocation() != null) user.setLocation(request.getLocation().trim());
        if (request.getCollegeName() != null) user.setCollegeName(request.getCollegeName().trim());
        if (request.getCourse() != null) user.setCourse(request.getCourse().trim());
        if (request.getDepartment() != null) user.setDepartment(request.getDepartment().trim());
        if (request.getCgpa() != null) user.setCgpa(request.getCgpa().trim());
        if (request.getAboutMe() != null) user.setAboutMe(request.getAboutMe().trim());

        userRepository.save(user);
        return ResponseEntity.ok(user);
    }
}
