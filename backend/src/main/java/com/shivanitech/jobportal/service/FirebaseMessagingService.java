package com.shivanitech.jobportal.service;

import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.AndroidConfig;
import com.google.firebase.messaging.AndroidNotification;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.Notification;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class FirebaseMessagingService {

    /**
     * Send a push notification to a specific device token.
     */
    public String sendPushNotification(String targetToken, String title, String body, Map<String, String> data) {
        return sendPushNotification(targetToken, title, body, "shivani_ch_jobs_v2", "shivani_job_alert", data);
    }

    /**
     * Send a push notification with an Android notification channel and distinct sound resource.
     */
    public String sendPushNotification(
            String targetToken,
            String title,
            String body,
            String channelId,
            String soundName,
            Map<String, String> data
    ) {
        if (targetToken == null || targetToken.trim().isEmpty()) {
            return null;
        }
        if (FirebaseApp.getApps().isEmpty()) {
            return null;
        }

        Notification notification = Notification.builder()
                .setTitle(title)
                .setBody(body)
                .build();

        AndroidNotification.Builder androidNotifBuilder = AndroidNotification.builder()
                .setTitle(title)
                .setBody(body)
                .setColor("#2563EB")
                .setIcon("ic_stat_shivani")
                .setVisibility(AndroidNotification.Visibility.PUBLIC);

        if (channelId != null && !channelId.isBlank()) {
            androidNotifBuilder.setChannelId(channelId);
        }
        if (soundName != null && !soundName.isBlank()) {
            androidNotifBuilder.setSound(soundName);
        }

        AndroidConfig androidConfig = AndroidConfig.builder()
                .setPriority(AndroidConfig.Priority.HIGH)
                .setNotification(androidNotifBuilder.build())
                .build();

        Message.Builder messageBuilder = Message.builder()
                .setToken(targetToken.trim())
                .setNotification(notification)
                .setAndroidConfig(androidConfig);

        if (data != null && !data.isEmpty()) {
            messageBuilder.putAllData(data);
        }

        try {
            return FirebaseMessaging.getInstance().send(messageBuilder.build());
        } catch (FirebaseMessagingException | IllegalStateException e) {
            System.err.println("Error sending Firebase message: " + e.getMessage());
            return null;
        }
    }
}
