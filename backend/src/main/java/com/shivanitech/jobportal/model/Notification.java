package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class Notification {
    private Long id;
    private User user;
    private String title;
    private String message;
    private String type; // WELCOME, NEW_JOB, APPLICATION_SUBMITTED, STATUS_UPDATE, TEST_COMPLETED, ADMIN_NEW_USER, ADMIN_NEW_JOB, ADMIN_USER_TEST, ADMIN_NEW_APPLY, DAILY_DIGEST, WEEKLY_DIGEST, MONTHLY_DIGEST
    private Long jobId;
    private Long applicationId;
    private String targetScreen; // Home, JobDetails, Track, Notifications, EditSeekerProfile
    private String soundKey; // welcome, job, status, admin, digest
    private boolean isRead = false;
    private LocalDateTime createdAt = LocalDateTime.now();
}
