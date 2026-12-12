package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SavedJob {
    private Long id;
    private User seeker;
    private Job job;
    private LocalDateTime savedAt = LocalDateTime.now();
}
