package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SeoResearchArticle {
    private Long id;
    private String slug;
    private String category;
    private String title;
    private String description;
    private String keywords;
    private String h1;
    private String summary;
    private String readTime = "6 min read";
    private String methodology;
    private List<String> dataSources = new ArrayList<>();
    private List<Map<String, Object>> sections = new ArrayList<>();
    private List<Map<String, String>> faqs = new ArrayList<>();
    private List<Map<String, String>> relatedLinks = new ArrayList<>();
    private String status = "DRAFT"; // DRAFT, IN_REVIEW, PUBLISHED
    private String authorName;
    private String reviewerName;
    private String reviewNotes;
    private Boolean useLivePlatformData = false;
    private LocalDateTime publishedAt;
    private LocalDateTime updatedAt = LocalDateTime.now();
}
