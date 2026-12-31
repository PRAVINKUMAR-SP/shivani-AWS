package com.shivanitech.jobportal.service;

import com.shivanitech.jobportal.repository.JobRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class JobLifecycleScheduler {

    @Autowired
    private JobRepository jobRepository;

    @Scheduled(cron = "0 15 * * * *")
    public void deactivateExpiredJobs() {
        try {
            int updated = jobRepository.deactivateExpiredJobs();
            if (updated > 0) {
                log.info("Deactivated {} expired job posting(s) for sitemap/SEO hygiene.", updated);
            }
        } catch (Exception e) {
            log.warn("Expired job cleanup skipped: {}", e.getMessage());
        }
    }
}
