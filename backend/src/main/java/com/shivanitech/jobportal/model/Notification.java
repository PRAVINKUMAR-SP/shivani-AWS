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
    private String message;
    private String type; // VIEW, UPDATE, INFO
    private boolean isRead = false;
    private LocalDateTime createdAt = LocalDateTime.now();
}
