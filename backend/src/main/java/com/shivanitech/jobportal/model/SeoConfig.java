package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SeoConfig {
    private Long id = 1L;
    private String businessName = "Shivani Technologies";
    private String verifiedLocation = "Villivakkam, Chennai - 600049";
    private String googleBusinessProfileUrl = "";
    private String googleReviewUrl = "";
    private LocalDateTime updatedAt = LocalDateTime.now();
}
