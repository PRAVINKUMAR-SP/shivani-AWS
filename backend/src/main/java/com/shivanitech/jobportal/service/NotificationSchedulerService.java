package com.shivanitech.jobportal.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class NotificationSchedulerService {

    @Autowired
    private AppNotificationService appNotificationService;

    /**
     * Daily notification digest at 9:00 AM IST.
     */
    @Scheduled(cron = "0 0 9 * * *", zone = "Asia/Kolkata")
    public void sendDailyDigest() {
        appNotificationService.notifyDigestForAllUsers("DAILY");
    }

    /**
     * Weekly notification digest every Monday at 10:00 AM IST.
     */
    @Scheduled(cron = "0 0 10 * * MON", zone = "Asia/Kolkata")
    public void sendWeeklyDigest() {
        appNotificationService.notifyDigestForAllUsers("WEEKLY");
    }

    /**
     * Monthly notification digest on the 1st of every month at 10:00 AM IST.
     */
    @Scheduled(cron = "0 0 10 1 * *", zone = "Asia/Kolkata")
    public void sendMonthlyDigest() {
        appNotificationService.notifyDigestForAllUsers("MONTHLY");
    }
}
