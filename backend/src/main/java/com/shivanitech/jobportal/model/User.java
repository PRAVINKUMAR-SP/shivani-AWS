package com.shivanitech.jobportal.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {
    private Long id;
    private String email;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;
    private Role role;
    private String name;
    private String phoneNo;
    private String resumeUrl;
    private String skills;
    private String jobRole;
    private String location;
    private String companyName;
    private String companyDescription;
    private String profilePicUrl;
    private Boolean isApproved = true;
    private String status = "PENDING";
    private String collegeName;
    private String course;
    private String department;
    private String cgpa;
    private String aboutMe;
    private String fcmToken;
    private LocalDateTime createdAt = LocalDateTime.now();
}
