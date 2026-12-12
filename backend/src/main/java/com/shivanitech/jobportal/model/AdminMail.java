package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminMail {
    private Long id;
    private String recipientEmail;
    private String subject;
    private String content;
    private LocalDateTime sentAt = LocalDateTime.now();
}
