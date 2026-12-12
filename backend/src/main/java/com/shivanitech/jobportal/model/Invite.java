package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class Invite {
    private Long id;
    private User employer;
    private User seeker;
    private Job job;
    private String message;
    private String status = "PENDING"; // PENDING, ACCEPTED, DECLINED
    private LocalDateTime createdAt = LocalDateTime.now();
}
