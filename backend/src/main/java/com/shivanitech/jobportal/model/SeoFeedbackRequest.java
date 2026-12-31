package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SeoFeedbackRequest {
    private Long id;
    private String recipientName;
    private String recipientEmail;
    private String recipientType; // Employer, Partner, Candidate, Client
    private String companyOrRole;
    private String interactionContext;
    private String status = "Draft"; // Draft, Requested, Received, Responded
    private Integer ratingReceived; // Optional 1-5 only if real review received externally
    private String feedbackSummary;
    private String draftReply;
    private LocalDateTime requestSentAt;
    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();
}
