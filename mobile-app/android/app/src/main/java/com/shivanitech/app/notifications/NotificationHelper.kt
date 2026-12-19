package com.shivanitech.app.notifications

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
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

  private val LEGACY_CHANNEL_IDS = listOf(
      "shivani_ch_welcome_v1",
      "shivani_ch_jobs_v1",
      "shivani_ch_status_v1",
      "shivani_ch_admin_v1",
      "shivani_ch_digest_v1"
  )

  @Volatile
  private var cachedLargeIcon: Bitmap? = null

  data class ChannelSpec(
      val channelId: String,
      val name: String,
      val description: String,
      val rawSoundRes: Int,
      val rawSoundName: String,
      val importance: Int,
      val accentColor: Int,
      val subText: String,
      val categoryConstant: String,
      val vibrationPattern: LongArray
  )

  private fun specForCategory(category: String?): ChannelSpec {
    return when (category?.lowercase()) {
      "welcome" -> ChannelSpec(
          channelId = "shivani_ch_welcome_v2",
          name = "Welcome & Onboarding",
          description = "First-time profile welcome notifications with distinct welcome chime",
          rawSoundRes = R.raw.shivani_welcome,
          rawSoundName = "shivani_welcome",
          importance = NotificationManager.IMPORTANCE_HIGH,
          accentColor = 0xFF059669.toInt(),
          subText = "Welcome to Shivani Tech",
          categoryConstant = NotificationCompat.CATEGORY_SOCIAL,
          vibrationPattern = longArrayOf(0, 220, 90, 280)
      )
      "status" -> ChannelSpec(
          channelId = "shivani_ch_status_v2",
          name = "Application Tracking & Status",
          description = "Live application tracking, shortlisting, acceptance, and test result updates",
          rawSoundRes = R.raw.shivani_status_update,
          rawSoundName = "shivani_status_update",
          importance = NotificationManager.IMPORTANCE_HIGH,
          accentColor = 0xFF4F46E5.toInt(),
          subText = "Application Tracker",
          categoryConstant = NotificationCompat.CATEGORY_STATUS,
          vibrationPattern = longArrayOf(0, 180, 80, 180, 80, 260)
      )
      "admin" -> ChannelSpec(
          channelId = "shivani_ch_admin_v2",
          name = "Admin Activity Alerts",
          description = "Admin alerts for new users, new jobs, skill tests, and new applications",
          rawSoundRes = R.raw.shivani_admin_alert,
          rawSoundName = "shivani_admin_alert",
          importance = NotificationManager.IMPORTANCE_HIGH,
          accentColor = 0xFF7C3AED.toInt(),
          subText = "Admin Alert",
          categoryConstant = NotificationCompat.CATEGORY_MESSAGE,
          vibrationPattern = longArrayOf(0, 260, 100, 260)
      )
      "digest" -> ChannelSpec(
          channelId = "shivani_ch_digest_v2",
          name = "Daily, Weekly & Monthly Digests",
          description = "Scheduled daily job alerts, weekly career roundups, and monthly digests",
          rawSoundRes = R.raw.shivani_digest,
          rawSoundName = "shivani_digest",
          importance = NotificationManager.IMPORTANCE_HIGH,
          accentColor = 0xFFD97706.toInt(),
          subText = "Career Digest",
          categoryConstant = NotificationCompat.CATEGORY_RECOMMENDATION,
          vibrationPattern = longArrayOf(0, 240, 110, 200)
      )
      else -> ChannelSpec(
          channelId = "shivani_ch_jobs_v2",
          name = "New Job Openings",
          description = "Instant alerts when new matching jobs are posted",
          rawSoundRes = R.raw.shivani_job_alert,
          rawSoundName = "shivani_job_alert",
          importance = NotificationManager.IMPORTANCE_HIGH,
          accentColor = 0xFF2563EB.toInt(),
          subText = "New Job Opening",
          categoryConstant = NotificationCompat.CATEGORY_RECOMMENDATION,
          vibrationPattern = longArrayOf(0, 220, 90, 240)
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

    for (legacyId in LEGACY_CHANNEL_IDS) {
      if (manager.getNotificationChannel(legacyId) != null) {
        manager.deleteNotificationChannel(legacyId)
      }
    }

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
          lightColor = spec.accentColor
          setShowBadge(true)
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

  fun canScheduleExactAlarms(context: Context): Boolean {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return false
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) am.canScheduleExactAlarms() else true
  }

  fun isBatteryOptimizationIgnored(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true
    val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return false
    return pm.isIgnoringBatteryOptimizations(context.packageName)
  }

  fun openReliabilitySettings(context: Context) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !isBatteryOptimizationIgnored(context)) {
        val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
          data = Uri.parse("package:${context.packageName}")
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !canScheduleExactAlarms(context)) {
        val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
          data = Uri.parse("package:${context.packageName}")
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return
      }
      val appIntent = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
        putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(appIntent)
    } catch (_: Exception) {
      try {
        val fallback = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
          data = Uri.parse("package:${context.packageName}")
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(fallback)
      } catch (_: Exception) {
      }
    }
  }

  private fun getLargeIconBitmap(context: Context): Bitmap? {
    cachedLargeIcon?.let { return it }
    return try {
      val bmp = BitmapFactory.decodeResource(context.resources, R.mipmap.ic_launcher)
      cachedLargeIcon = bmp
      bmp
    } catch (_: Exception) {
      null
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

    val actionLabel = when (clickScreen) {
      "JobDetails" -> "View Job"
      "Track" -> "Open Tracker"
      "Notifications" -> "View Alert"
      else -> "Open App"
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

    val cleanTitle = title.trim().ifBlank { "Shivani Technologies" }
    val cleanBody = body.trim()

    val builder = NotificationCompat.Builder(context, spec.channelId)
        .setSmallIcon(R.drawable.ic_stat_shivani)
        .setColor(spec.accentColor)
        .setSubText(spec.subText)
        .setContentTitle(cleanTitle)
        .setContentText(cleanBody)
        .setStyle(
            NotificationCompat.BigTextStyle()
                .setBigContentTitle(cleanTitle)
                .bigText(cleanBody)
                .setSummaryText("Shivani Technologies • ${spec.subText}")
        )
        .setCategory(spec.categoryConstant)
        .setAutoCancel(true)
        .setOnlyAlertOnce(false)
        .setWhen(System.currentTimeMillis())
        .setShowWhen(true)
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setSound(soundUri(context, spec))
        .setVibrate(spec.vibrationPattern)
        .setLights(spec.accentColor, 800, 1200)
        .setContentIntent(pendingIntent)
        .addAction(0, actionLabel, pendingIntent)

    getLargeIconBitmap(context)?.let { bmp ->
      builder.setLargeIcon(bmp)
    }

    manager.notify(displayId, builder.build())
  }
}
