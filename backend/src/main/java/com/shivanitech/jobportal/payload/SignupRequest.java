package com.shivanitech.jobportal.payload;

import lombok.Data;

@Data
public class SignupRequest {
    private String name;
    private String email;
    private String password;
    private String role; // "SEEKER" or "EMPLOYER"
    private String phoneNo;
    private String companyName;
    private String location;
    private String profilePicUrl;
    private String resumeUrl;
    private String skills;
    private String jobRole;
}
