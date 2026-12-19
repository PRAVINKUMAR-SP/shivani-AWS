package com.shivanitech.app.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import java.util.concurrent.Executors

class NotificationAlarmReceiver : BroadcastReceiver() {

  companion object {
    private val executor = Executors.newSingleThreadExecutor()
  }

  override fun onReceive(context: Context, intent: Intent?) {
    val action = intent?.action ?: return
    val appCtx = context.applicationContext

    when (action) {
      NotificationScheduler.ACTION_WELCOME_ALARM -> {
        val rawName = intent.getStringExtra("name")?.trim().orEmpty()
        val firstName = rawName.split(Regex("\\s+")).firstOrNull()?.takeIf { it.isNotBlank() }
            ?: NotificationStore.getUserName(appCtx).split(Regex("\\s+")).firstOrNull()?.takeIf { it.isNotBlank() }
            ?: "there"
        val city = intent.getStringExtra("location")?.trim()?.takeIf { it.isNotBlank() }
            ?: NotificationStore.getLocation(appCtx).takeIf { it.isNotBlank() }
            ?: "your city"

        NotificationHelper.showNotification(
            context = appCtx,
            displayId = NotificationScheduler.nextDisplayId(),
            title = "Welcome to Shivani Technologies, $firstName!",
            body = "Your profile in $city is live. Explore verified openings, complete your Top Skills & Education, and attend a Skill Assessment!",
            category = "welcome",
            type = "WELCOME",
            targetScreen = "Home"
        )
      }

      NotificationScheduler.ACTION_TEST_ALARM -> {
        val title = intent.getStringExtra("title") ?: "Shivani Technologies Alert"
        val body = intent.getStringExtra("body") ?: "Tap to open Shivani Technologies."
        val category = intent.getStringExtra("category") ?: "job"
        val targetScreen = intent.getStringExtra("targetScreen") ?: "Notifications"
        NotificationHelper.showNotification(
            context = appCtx,
            displayId = NotificationScheduler.nextDisplayId(),
            title = title,
            body = body,
            category = category,
            type = category.uppercase(),
            targetScreen = targetScreen
        )
      }

      NotificationScheduler.ACTION_BG_SYNC -> {
        val pendingResult = goAsync()
        executor.execute {
          val pm = appCtx.getSystemService(Context.POWER_SERVICE) as? PowerManager
          val wakeLock = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ShivaniTech:BgSyncAlarm")?.apply {
            setReferenceCounted(false)
            acquire(45_000L)
          }
          try {
            NotificationStore.setNextBgSyncMs(appCtx, 0L)
            NotificationScheduler.syncAndNotifyNow(appCtx)
            NotificationScheduler.scheduleNextBackgroundSyncAlarm(appCtx, force = true)
          } finally {
            try {
              if (wakeLock?.isHeld == true) {
                wakeLock.release()
              }
            } catch (_: Exception) {
            }
            pendingResult.finish()
          }
        }
      }

      NotificationScheduler.ACTION_DAILY_DIGEST,
      NotificationScheduler.ACTION_WEEKLY_DIGEST,
      NotificationScheduler.ACTION_MONTHLY_DIGEST -> {
        val pendingResult = goAsync()
        val cadence = when (action) {
          NotificationScheduler.ACTION_WEEKLY_DIGEST -> "WEEKLY"
          NotificationScheduler.ACTION_MONTHLY_DIGEST -> "MONTHLY"
          else -> "DAILY"
        }
        executor.execute {
          val pm = appCtx.getSystemService(Context.POWER_SERVICE) as? PowerManager
          val wakeLock = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ShivaniTech:DigestAlarm")?.apply {
            setReferenceCounted(false)
            acquire(45_000L)
          }
          try {
            val expectedType = "${cadence}_DIGEST"
            val summary = NotificationScheduler.syncAndNotifyNow(appCtx, expectedType)

            if (!summary.digestDeliveredFromServer) {
              val enabled = when (cadence) {
                "WEEKLY" -> NotificationStore.isWeeklyEnabled(appCtx)
                "MONTHLY" -> NotificationStore.isMonthlyEnabled(appCtx)
                else -> NotificationStore.isDailyEnabled(appCtx)
              }
              if (enabled) {
                val fname = NotificationStore.getUserName(appCtx).split(Regex("\\s+")).firstOrNull()?.takeIf { it.isNotBlank() } ?: "Job Seeker"
                val (title, body) = when (cadence) {
                  "WEEKLY" -> Pair(
                      "Weekly Career Digest • Shivani Tech",
                      "Hi $fname! Fresh IT & enterprise roles were added this week. Check your Job Tracker and Skill Tests today."
                  )
                  "MONTHLY" -> Pair(
                      "Monthly Hiring Digest • Shivani Tech",
                      "New month, new opportunities $fname! Review top hiring companies, update your resume, and explore matching openings."
                  )
                  else -> Pair(
                      "Daily Job Alert • Shivani Tech",
                      "Good morning $fname! Open Shivani Tech to browse today's verified jobs and track your applications."
                  )
                }
                NotificationHelper.showNotification(
                    context = appCtx,
                    displayId = NotificationScheduler.nextDisplayId(),
                    title = title,
                    body = body,
                    category = "digest",
                    type = expectedType,
                    targetScreen = "Home"
                )
              }
            }

            NotificationScheduler.rescheduleDigestAlarms(appCtx)
          } finally {
            try {
              if (wakeLock?.isHeld == true) {
                wakeLock.release()
              }
            } catch (_: Exception) {
            }
            pendingResult.finish()
          }
        }
      }
    }
  }
}
