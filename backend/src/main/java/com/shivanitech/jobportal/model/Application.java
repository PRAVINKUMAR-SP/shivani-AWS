package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class Application {
    private Long id;
    private Job job;
    private User seeker;
    private String status = "PENDING"; // PENDING, ACCEPTED, REJECTED
    private LocalDateTime appliedAt = LocalDateTime.now();
}
