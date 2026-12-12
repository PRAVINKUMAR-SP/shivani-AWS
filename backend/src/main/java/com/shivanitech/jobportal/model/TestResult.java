package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TestResult {
    private Long id;
    private User user;
    private int score;
    private int totalQuestions;
    private String testTitle;
    private LocalDateTime completedAt = LocalDateTime.now();
}
