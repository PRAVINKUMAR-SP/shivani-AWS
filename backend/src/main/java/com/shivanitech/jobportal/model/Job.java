package com.shivanitech.jobportal.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class Job {
    private Long id;
    private String title;
    private String company;
    private String location;
    private String salary;
    private String type;
    private String description;
    private List<String> tags;
    private User employer;
    private LocalDateTime postedAt = LocalDateTime.now();
}
