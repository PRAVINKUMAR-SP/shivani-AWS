package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SeoProspect {
    private Long id;
    private String name;
    private String category; // College, Company, Publication, Community, Business Association
    private String domain;
    private String websiteUrl;
    private String contactName;
    private String contactEmail;
    private String targetLandingPage;
    private String status = "Not Contacted"; // Not Contacted, Contacted, Replied, Interested, Published, Rejected
    private String verifiedBacklinkUrl;
    private String referringDomain;
    private String anchorText;
    private Boolean linkVerified = false;
    private LocalDateTime lastCheckedAt;
    private LocalDate nextFollowUpDate;
    private String notes;
    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();
}
