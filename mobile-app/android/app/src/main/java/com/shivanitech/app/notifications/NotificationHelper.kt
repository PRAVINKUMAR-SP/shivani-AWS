package com.shivanitech.app.notifications

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.shivanitech.app.MainActivity
import com.shivanitech.app.R

object NotificationHelper {
  const val EXTRA_FROM_NOTIFICATION = "shivani_from_notification"
  const val EXTRA_TARGET_SCREEN = "shivani_target_screen"
  const val EXTRA_TYPE = "shivani_notification_type"
  const val EXTRA_JOB_ID = "shivani_job_id"
  const val EXTRA_NOTIFICATION_ID = "shivani_backend_notification_id"
  const val EXTRA_TITLE = "shivani_notification_title"
  const val EXTRA_BODY = "shivani_notification_body"

  data class ChannelSpec(
      val channelId: String,
      val name: String,
      val description: String,
      val rawSoundRes: Int,
      val rawSoundName: String,
      val importance: Int,
      val vibrationPattern: LongArray
  )

  private fun specForCategory(category: String?): ChannelSpec {
    return when (category?.lowercase()) {
      "welcome" -> ChannelSpec(
          channelId = "shivani_ch_welcome_v1",
          name = "Welcome & Onboarding",
          description = "First-time profile welcome notifications with distinct welcome chime",
          rawSoundRes = R.raw.shivani_welcome,
          rawSoundName = "shivani_welcome",
          importance = NotificationManager.IMPORTANCE_HIGH,
          vibrationPattern = longArrayOf(0, 180, 90, 220)
      )
      "status" -> ChannelSpec(
          channelId = "shivani_ch_status_v1",
          name = "Application Tracking & Status",
          description = "Live application tracking, shortlisting, acceptance, and test result updates",
          rawSoundRes = R.raw.shivani_status_update,
          rawSoundName = "shivani_status_update",
          importance = NotificationManager.IMPORTANCE_HIGH,
          vibrationPattern = longArrayOf(0, 150, 80, 150, 80, 200)
      )
      "admin" -> ChannelSpec(
          channelId = "shivani_ch_admin_v1",
          name = "Admin Activity Alerts",
          description = "Admin alerts for new users, new jobs, skill tests, and new applications",
          rawSoundRes = R.raw.shivani_admin_alert,
          rawSoundName = "shivani_admin_alert",
          importance = NotificationManager.IMPORTANCE_HIGH,
          vibrationPattern = longArrayOf(0, 250, 100, 250)
      )
      "digest" -> ChannelSpec(
          channelId = "shivani_ch_digest_v1",
          name = "Daily, Weekly & Monthly Digests",
          description = "Scheduled daily job alerts, weekly career roundups, and monthly digests",
          rawSoundRes = R.raw.shivani_digest,
          rawSoundName = "shivani_digest",
          importance = NotificationManager.IMPORTANCE_DEFAULT,
          vibrationPattern = longArrayOf(0, 220, 120, 160)
      )
      else -> ChannelSpec(
          channelId = "shivani_ch_jobs_v1",
          name = "New Job Openings",
          description = "Instant alerts when new matching jobs are posted",
          rawSoundRes = R.raw.shivani_job_alert,
          rawSoundName = "shivani_job_alert",
          importance = NotificationManager.IMPORTANCE_HIGH,
          vibrationPattern = longArrayOf(0, 200, 100, 180)
      )
    }
  }

  fun resolveCategory(type: String?, soundKey: String?): String {
    val sk = soundKey?.trim()?.lowercase()
    if (sk in setOf("welcome", "job", "status", "admin", "digest")) {
      return sk!!
    }
    val t = type?.trim()?.uppercase() ?: ""
    return when {
      t == "WELCOME" -> "welcome"
      t.startsWith("ADMIN_") || t == "NEW_APPLICATION" -> "admin"
      t.endsWith("_DIGEST") -> "digest"
      t == "APPLICATION_SUBMITTED" || t == "STATUS_UPDATE" || t == "TEST_COMPLETED" -> "status"
      else -> "job"
    }
  }

  fun soundUri(context: Context, spec: ChannelSpec): Uri =
      Uri.parse("${ContentResolver.SCHEME_ANDROID_RESOURCE}://${context.packageName}/${spec.rawSoundRes}")

  fun ensureAllChannels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return

    val audioAttributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()

    val categories = listOf("welcome", "job", "status", "admin", "digest")
    for (cat in categories) {
      val spec = specForCategory(cat)
      if (manager.getNotificationChannel(spec.channelId) == null) {
        val channel = NotificationChannel(spec.channelId, spec.name, spec.importance).apply {
          description = spec.description
          setSound(soundUri(context, spec), audioAttributes)
          enableVibration(true)
          vibrationPattern = spec.vibrationPattern
          enableLights(true)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
        manager.createNotificationChannel(channel)
      }
    }
  }

  fun hasNotificationPermission(context: Context): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
          PackageManager.PERMISSION_GRANTED
    } else {
      true
    }
  }

  fun showNotification(
      context: Context,
      displayId: Int,
      title: String,
      body: String,
      category: String?,
      type: String? = null,
      targetScreen: String? = null,
      jobId: Long = 0L,
      backendNotificationId: Long = 0L
  ) {
    if (!hasNotificationPermission(context)) return
    ensureAllChannels(context)

    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
    val resolvedCategory = resolveCategory(type, category)
    val spec = specForCategory(resolvedCategory)

    val clickScreen = when {
      !targetScreen.isNullOrBlank() -> targetScreen
      jobId > 0L -> "JobDetails"
      resolvedCategory == "status" -> "Track"
      resolvedCategory == "welcome" || resolvedCategory == "digest" -> "Home"
      else -> "Notifications"
    }

    val launchIntent = Intent(context, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
      putExtra(EXTRA_FROM_NOTIFICATION, true)
      putExtra(EXTRA_TARGET_SCREEN, clickScreen)
      putExtra(EXTRA_TYPE, type ?: resolvedCategory.uppercase())
      putExtra(EXTRA_JOB_ID, jobId)
      putExtra(EXTRA_NOTIFICATION_ID, backendNotificationId)
      putExtra(EXTRA_TITLE, title)
      putExtra(EXTRA_BODY, body)
    }

    val pendingIntent = PendingIntent.getActivity(
        context,
        displayId,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val builder = NotificationCompat.Builder(context, spec.channelId)
        .setSmallIcon(R.mipmap.ic_launcher)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setAutoCancel(true)
        .setPriority(
            if (spec.importance == NotificationManager.IMPORTANCE_HIGH)
              NotificationCompat.PRIORITY_HIGH
            else
              NotificationCompat.PRIORITY_DEFAULT
        )
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setSound(soundUri(context, spec))
        .setVibrate(spec.vibrationPattern)
        .setContentIntent(pendingIntent)

    manager.notify(displayId, builder.build())
  }
}
