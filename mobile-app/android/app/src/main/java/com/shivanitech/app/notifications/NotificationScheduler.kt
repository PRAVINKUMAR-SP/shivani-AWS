package com.shivanitech.app.notifications

import android.app.AlarmManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobScheduler
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.Calendar
import java.util.concurrent.atomic.AtomicInteger

object NotificationScheduler {
  private const val BASE_URL = "https://shivanitech.in"
  private const val JOB_SYNC_ID = 7101
  private const val JOB_ONESHOT_SYNC_ID = 7102
  private const val BG_SYNC_INTERVAL_MS = 2 * 60 * 1000L

  private const val REQ_WELCOME = 8101
  private const val REQ_DAILY = 8102
  private const val REQ_WEEKLY = 8103
  private const val REQ_MONTHLY = 8104
  private const val REQ_BG_SYNC = 8105
  private const val REQ_TEST_BASE = 8200

  const val ACTION_WELCOME_ALARM = "com.shivanitech.app.ACTION_WELCOME_ALARM"
  const val ACTION_DAILY_DIGEST = "com.shivanitech.app.ACTION_DAILY_DIGEST"
  const val ACTION_WEEKLY_DIGEST = "com.shivanitech.app.ACTION_WEEKLY_DIGEST"
  const val ACTION_MONTHLY_DIGEST = "com.shivanitech.app.ACTION_MONTHLY_DIGEST"
  const val ACTION_BG_SYNC = "com.shivanitech.app.ACTION_BG_SYNC"
  const val ACTION_TEST_ALARM = "com.shivanitech.app.ACTION_TEST_ALARM"

  private val displaySeq = AtomicInteger(9000)

  fun nextDisplayId(seed: Long = 0L): Int {
    return if (seed > 0L) (10000 + (seed % 50000).toInt()) else displaySeq.incrementAndGet()
  }

  private fun setWakeAlarm(context: Context, triggerAtMs: Long, requestCode: Int, intent: Intent) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val pi = PendingIntent.getBroadcast(
        context,
        requestCode,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        if (am.canScheduleExactAlarms()) {
          am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
        } else {
          am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
        }
      } else {
        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
      }
    } catch (_: SecurityException) {
      am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
    }
  }

  private fun cancelAlarm(context: Context, requestCode: Int, action: String) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val intent = Intent(context, NotificationAlarmReceiver::class.java).setAction(action)
    val pi = PendingIntent.getBroadcast(
        context,
        requestCode,
        intent,
        PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
    )
    if (pi != null) {
      am.cancel(pi)
      pi.cancel()
    }
  }

  fun scheduleWelcomeAlarm(context: Context, name: String, location: String, delayMs: Long = 10_000L) {
    val intent = Intent(context, NotificationAlarmReceiver::class.java).apply {
      action = ACTION_WELCOME_ALARM
      putExtra("name", name)
      putExtra("location", location)
    }
    setWakeAlarm(context, System.currentTimeMillis() + delayMs, REQ_WELCOME, intent)
    NotificationStore.markWelcomeScheduled(context)
  }

  fun scheduleDelayedCustomAlarm(
      context: Context,
      title: String,
      body: String,
      category: String,
      targetScreen: String,
      delayMs: Long
  ) {
    val req = REQ_TEST_BASE + ((System.currentTimeMillis() % 50).toInt())
    val intent = Intent(context, NotificationAlarmReceiver::class.java).apply {
      action = ACTION_TEST_ALARM
      putExtra("title", title)
      putExtra("body", body)
      putExtra("category", category)
      putExtra("targetScreen", targetScreen)
    }
    setWakeAlarm(context, System.currentTimeMillis() + delayMs, req, intent)
  }

  fun scheduleAllPeriodicWork(context: Context) {
    NotificationHelper.ensureAllChannels(context)
    scheduleJobService(context)
    scheduleOneShotFallbackJob(context)
    scheduleNextBackgroundSyncAlarm(context, force = false)
    rescheduleDigestAlarms(context)
  }

  fun scheduleJobService(context: Context) {
    val scheduler = context.getSystemService(Context.JOB_SCHEDULER_SERVICE) as? JobScheduler ?: return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && scheduler.getPendingJob(JOB_SYNC_ID) != null) {
      return
    }
    val component = ComponentName(context, NotificationSyncJobService::class.java)
    val job = JobInfo.Builder(JOB_SYNC_ID, component)
        .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
        .setPersisted(true)
        .setPeriodic(15 * 60 * 1000L)
        .build()
    scheduler.schedule(job)
  }

  fun scheduleOneShotFallbackJob(context: Context) {
    val scheduler = context.getSystemService(Context.JOB_SCHEDULER_SERVICE) as? JobScheduler ?: return
    val component = ComponentName(context, NotificationSyncJobService::class.java)
    val job = JobInfo.Builder(JOB_ONESHOT_SYNC_ID, component)
        .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
        .setPersisted(true)
        .setMinimumLatency(90_000L)
        .setOverrideDeadline(180_000L)
        .build()
    scheduler.schedule(job)
  }

  fun scheduleNextBackgroundSyncAlarm(context: Context, force: Boolean = false) {
    val now = System.currentTimeMillis()
    val scheduledFor = NotificationStore.getNextBgSyncMs(context)
    if (!force && scheduledFor > now + 5_000L && scheduledFor <= now + BG_SYNC_INTERVAL_MS + 60_000L) {
      return
    }
    val nextTrigger = now + BG_SYNC_INTERVAL_MS
    val intent = Intent(context, NotificationAlarmReceiver::class.java).setAction(ACTION_BG_SYNC)
    setWakeAlarm(context, nextTrigger, REQ_BG_SYNC, intent)
    NotificationStore.setNextBgSyncMs(context, nextTrigger)
  }

  fun rescheduleDigestAlarms(context: Context) {
    if (NotificationStore.isDailyEnabled(context)) {
      val nextDaily = nextTimeForDaily(hour = 9, minute = 0)
      setWakeAlarm(
          context,
          nextDaily,
          REQ_DAILY,
          Intent(context, NotificationAlarmReceiver::class.java).setAction(ACTION_DAILY_DIGEST)
      )
    } else {
      cancelAlarm(context, REQ_DAILY, ACTION_DAILY_DIGEST)
    }

    if (NotificationStore.isWeeklyEnabled(context)) {
      val nextWeekly = nextTimeForWeekly(dayOfWeek = Calendar.MONDAY, hour = 10, minute = 0)
      setWakeAlarm(
          context,
          nextWeekly,
          REQ_WEEKLY,
          Intent(context, NotificationAlarmReceiver::class.java).setAction(ACTION_WEEKLY_DIGEST)
      )
    } else {
      cancelAlarm(context, REQ_WEEKLY, ACTION_WEEKLY_DIGEST)
    }

    if (NotificationStore.isMonthlyEnabled(context)) {
      val nextMonthly = nextTimeForMonthly(dayOfMonth = 1, hour = 10, minute = 0)
      setWakeAlarm(
          context,
          nextMonthly,
          REQ_MONTHLY,
          Intent(context, NotificationAlarmReceiver::class.java).setAction(ACTION_MONTHLY_DIGEST)
      )
    } else {
      cancelAlarm(context, REQ_MONTHLY, ACTION_MONTHLY_DIGEST)
    }
  }

  private fun nextTimeForDaily(hour: Int, minute: Int): Long {
    val now = Calendar.getInstance()
    val next = Calendar.getInstance().apply {
      set(Calendar.HOUR_OF_DAY, hour)
      set(Calendar.MINUTE, minute)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    if (!next.after(now)) {
      next.add(Calendar.DAY_OF_YEAR, 1)
    }
    return next.timeInMillis
  }

  private fun nextTimeForWeekly(dayOfWeek: Int, hour: Int, minute: Int): Long {
    val now = Calendar.getInstance()
    val next = Calendar.getInstance().apply {
      set(Calendar.DAY_OF_WEEK, dayOfWeek)
      set(Calendar.HOUR_OF_DAY, hour)
      set(Calendar.MINUTE, minute)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    if (!next.after(now)) {
      next.add(Calendar.WEEK_OF_YEAR, 1)
    }
    return next.timeInMillis
  }

  private fun nextTimeForMonthly(dayOfMonth: Int, hour: Int, minute: Int): Long {
    val now = Calendar.getInstance()
    val next = Calendar.getInstance().apply {
      set(Calendar.DAY_OF_MONTH, dayOfMonth)
      set(Calendar.HOUR_OF_DAY, hour)
      set(Calendar.MINUTE, minute)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    if (!next.after(now)) {
      next.add(Calendar.MONTH, 1)
    }
    return next.timeInMillis
  }

  data class SyncSummary(val syncedNotifications: Int, val digestDeliveredFromServer: Boolean)

  /**
   * Synchronously polls backend notifications & public jobs when backgrounded or screen off.
   */
  fun syncAndNotifyNow(context: Context, expectedDigestType: String? = null): SyncSummary {
    val token = NotificationStore.getAuthToken(context)
    var notifiedCount = 0
    var digestFromServer = false
    val notifiedJobIds = mutableSetOf<Long>()

    if (token.isNotBlank()) {
      val jsonStr = httpGet("$BASE_URL/api/seeker/notifications", token)
      if (!jsonStr.isNullOrBlank()) {
        try {
          val arr = JSONArray(jsonStr)
          val lastSeen = NotificationStore.getLastSeenNotificationId(context)
          var maxId = lastSeen
          val toShow = mutableListOf<JSONObject>()

          for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            val id = obj.optLong("id", 0L)
            if (id > maxId) maxId = id
            val isRead = obj.optBoolean("read", false)
            if (!isRead && (lastSeen == 0L || id > lastSeen)) {
              toShow.add(obj)
            }
          }

          // When initializing on first run, show only the 2 latest unread items to avoid flood
          val itemsToDisplay = if (lastSeen == 0L) toShow.take(2) else toShow.take(5)
          for (obj in itemsToDisplay.reversed()) {
            val id = obj.optLong("id", 0L)
            val type = obj.optString("type", "INFO")
            val message = obj.optString("message", "").trim()
            if (message.isEmpty()) continue
            val title = obj.optString("title", "").ifBlank { deriveDefaultTitle(type) }
            val soundKey = obj.optString("soundKey", "")
            val targetScreen = obj.optString("targetScreen", "")
            val jobId = obj.optLong("jobId", 0L)
            if (jobId > 0L && (type == "NEW_JOB" || type == "ADMIN_NEW_JOB")) {
              notifiedJobIds.add(jobId)
            }
            if (expectedDigestType != null && type.equals(expectedDigestType, ignoreCase = true)) {
              digestFromServer = true
            }

            NotificationHelper.showNotification(
                context = context,
                displayId = nextDisplayId(id),
                title = title,
                body = message,
                category = NotificationHelper.resolveCategory(type, soundKey),
                type = type,
                targetScreen = targetScreen,
                jobId = jobId,
                backendNotificationId = id
            )
            notifiedCount++
          }

          if (maxId > lastSeen) {
            NotificationStore.setLastSeenNotificationId(context, maxId)
          }
        } catch (_: Exception) {
          // Keep resilient against transient JSON errors
        }
      }
    }

    // Check latest jobs so guests or missed job alerts also fire when a new job is added on the website
    val jobsJson = httpGet("$BASE_URL/api/jobs", null)
    if (!jobsJson.isNullOrBlank()) {
      try {
        val jobsArr = JSONArray(jobsJson)
        val lastJobId = NotificationStore.getLastSeenJobId(context)
        var maxJobId = lastJobId
        val newJobs = mutableListOf<JSONObject>()

        for (i in 0 until jobsArr.length()) {
          val job = jobsArr.optJSONObject(i) ?: continue
          val jId = job.optLong("id", 0L)
          if (jId > maxJobId) maxJobId = jId
          if (lastJobId > 0L && jId > lastJobId && !notifiedJobIds.contains(jId)) {
            newJobs.add(job)
          }
        }

        if (lastJobId > 0L) {
          for (job in newJobs.take(3)) {
            val jId = job.optLong("id", 0L)
            val title = job.optString("title", "New Job Opening")
            val company = job.optString("company", "Shivani Partner")
            val location = job.optString("location", "India")
            NotificationHelper.showNotification(
                context = context,
                displayId = nextDisplayId(50000L + jId),
                title = "New Job: $title",
                body = "$company is hiring for $title in $location. Tap to open app and apply!",
                category = "job",
                type = "NEW_JOB",
                targetScreen = "JobDetails",
                jobId = jId,
                backendNotificationId = 0L
            )
            notifiedCount++
          }
        }
        if (maxJobId > lastJobId) {
          NotificationStore.setLastSeenJobId(context, maxJobId)
        }
      } catch (_: Exception) {
      }
    }

    NotificationStore.setLastSyncMs(context, System.currentTimeMillis())
    return SyncSummary(notifiedCount, digestFromServer)
  }

  private fun deriveDefaultTitle(type: String): String {
    return when (type.uppercase()) {
      "WELCOME" -> "Welcome to Shivani Technologies!"
      "NEW_JOB" -> "New Job Opening"
      "APPLICATION_SUBMITTED" -> "Application Tracked"
      "STATUS_UPDATE" -> "Application Status Updated"
      "TEST_COMPLETED" -> "Skill Assessment Completed"
      "ADMIN_NEW_USER" -> "Admin: New User Registered"
      "ADMIN_NEW_JOB" -> "Admin: New Job Added"
      "ADMIN_USER_TEST" -> "Admin: User Completed Test"
      "ADMIN_NEW_APPLY" -> "Admin: New Job Application"
      "ADMIN_STATUS_UPDATE" -> "Admin: Application Status Update"
      "DAILY_DIGEST" -> "Daily Career Digest"
      "WEEKLY_DIGEST" -> "Weekly Job Roundup"
      "MONTHLY_DIGEST" -> "Monthly Career Summary"
      else -> "Shivani Technologies Alert"
    }
  }

  private fun httpGet(urlStr: String, bearerToken: String?): String? {
    var conn: HttpURLConnection? = null
    return try {
      val sep = if (urlStr.contains("?")) "&" else "?"
      val url = URL("${urlStr}${sep}_t=${System.currentTimeMillis()}")
      conn = (url.openConnection() as HttpURLConnection).apply {
        requestMethod = "GET"
        connectTimeout = 10_000
        readTimeout = 12_000
        useCaches = false
        setRequestProperty("Accept", "application/json")
        setRequestProperty("Cache-Control", "no-cache")
        setRequestProperty("Pragma", "no-cache")
        if (!bearerToken.isNullOrBlank()) {
          setRequestProperty("Authorization", "Bearer $bearerToken")
        }
      }
      if (conn.responseCode in 200..299) {
        BufferedReader(InputStreamReader(conn.inputStream)).use { reader ->
          reader.readText()
        }
      } else {
        null
      }
    } catch (_: Exception) {
      null
    } finally {
      conn?.disconnect()
    }
  }
}
