package com.shivanitech.app.notifications

import android.content.Context
import android.content.SharedPreferences

object NotificationStore {
  private const val PREFS_NAME = "shivani_notif_prefs"

  private const val KEY_AUTH_TOKEN = "auth_token"
  private const val KEY_USER_EMAIL = "user_email"
  private const val KEY_USER_NAME = "user_name"
  private const val KEY_USER_ROLE = "user_role"
  private const val KEY_JOB_ROLE = "job_role"
  private const val KEY_LOCATION = "user_location"

  private const val KEY_LAST_NOTIF_ID = "last_seen_notif_id"
  private const val KEY_LAST_JOB_ID = "last_seen_job_id"
  private const val KEY_LAST_SYNC_MS = "last_sync_ms"
  private const val KEY_NEXT_BG_SYNC_MS = "next_bg_sync_ms"

  private const val KEY_DAILY_ENABLED = "daily_enabled"
  private const val KEY_WEEKLY_ENABLED = "weekly_enabled"
  private const val KEY_MONTHLY_ENABLED = "monthly_enabled"

  private const val KEY_PENDING_WELCOME_NAME = "pending_welcome_name"
  private const val KEY_PENDING_WELCOME_LOCATION = "pending_welcome_location"
  private const val KEY_PENDING_WELCOME_ARMED = "pending_welcome_armed"
  private const val KEY_WELCOME_SCHEDULED = "welcome_scheduled"

  private fun prefs(context: Context): SharedPreferences =
      context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  fun saveSession(
      context: Context,
      token: String?,
      email: String?,
      name: String?,
      role: String?,
      jobRole: String?,
      location: String?
  ) {
    prefs(context).edit().apply {
      putString(KEY_AUTH_TOKEN, token ?: "")
      putString(KEY_USER_EMAIL, email ?: "")
      putString(KEY_USER_NAME, name ?: "")
      putString(KEY_USER_ROLE, role ?: "")
      putString(KEY_JOB_ROLE, jobRole ?: "")
      putString(KEY_LOCATION, location ?: "")
      apply()
    }
  }

  fun clearSession(context: Context) {
    prefs(context).edit().apply {
      remove(KEY_AUTH_TOKEN)
      remove(KEY_USER_EMAIL)
      remove(KEY_USER_NAME)
      remove(KEY_USER_ROLE)
      remove(KEY_JOB_ROLE)
      remove(KEY_LOCATION)
      remove(KEY_LAST_NOTIF_ID)
      remove(KEY_NEXT_BG_SYNC_MS)
      remove(KEY_PENDING_WELCOME_NAME)
      remove(KEY_PENDING_WELCOME_LOCATION)
      remove(KEY_PENDING_WELCOME_ARMED)
      remove(KEY_WELCOME_SCHEDULED)
      apply()
    }
  }

  fun getAuthToken(context: Context): String = prefs(context).getString(KEY_AUTH_TOKEN, "") ?: ""
  fun getUserName(context: Context): String = prefs(context).getString(KEY_USER_NAME, "") ?: ""
  fun getUserRole(context: Context): String = prefs(context).getString(KEY_USER_ROLE, "") ?: ""
  fun getLocation(context: Context): String = prefs(context).getString(KEY_LOCATION, "") ?: ""

  fun getLastSeenNotificationId(context: Context): Long = prefs(context).getLong(KEY_LAST_NOTIF_ID, 0L)
  fun setLastSeenNotificationId(context: Context, id: Long) {
    val current = getLastSeenNotificationId(context)
    if (id > current) {
      prefs(context).edit().putLong(KEY_LAST_NOTIF_ID, id).apply()
    }
  }

  fun getLastSeenJobId(context: Context): Long = prefs(context).getLong(KEY_LAST_JOB_ID, 0L)
  fun setLastSeenJobId(context: Context, id: Long) {
    val current = getLastSeenJobId(context)
    if (id > current) {
      prefs(context).edit().putLong(KEY_LAST_JOB_ID, id).apply()
    }
  }

  fun getLastSyncMs(context: Context): Long = prefs(context).getLong(KEY_LAST_SYNC_MS, 0L)
  fun setLastSyncMs(context: Context, ts: Long) {
    prefs(context).edit().putLong(KEY_LAST_SYNC_MS, ts).apply()
  }

  fun getNextBgSyncMs(context: Context): Long = prefs(context).getLong(KEY_NEXT_BG_SYNC_MS, 0L)
  fun setNextBgSyncMs(context: Context, ts: Long) {
    prefs(context).edit().putLong(KEY_NEXT_BG_SYNC_MS, ts).apply()
  }

  fun isDailyEnabled(context: Context): Boolean = prefs(context).getBoolean(KEY_DAILY_ENABLED, true)
  fun isWeeklyEnabled(context: Context): Boolean = prefs(context).getBoolean(KEY_WEEKLY_ENABLED, true)
  fun isMonthlyEnabled(context: Context): Boolean = prefs(context).getBoolean(KEY_MONTHLY_ENABLED, true)

  fun setSchedules(context: Context, daily: Boolean, weekly: Boolean, monthly: Boolean) {
    prefs(context).edit().apply {
      putBoolean(KEY_DAILY_ENABLED, daily)
      putBoolean(KEY_WEEKLY_ENABLED, weekly)
      putBoolean(KEY_MONTHLY_ENABLED, monthly)
      apply()
    }
  }

  fun armPendingWelcome(context: Context, name: String, location: String) {
    prefs(context).edit().apply {
      putString(KEY_PENDING_WELCOME_NAME, name)
      putString(KEY_PENDING_WELCOME_LOCATION, location)
      putBoolean(KEY_PENDING_WELCOME_ARMED, true)
      putBoolean(KEY_WELCOME_SCHEDULED, false)
      apply()
    }
  }

  fun isPendingWelcomeArmed(context: Context): Boolean {
    val p = prefs(context)
    return p.getBoolean(KEY_PENDING_WELCOME_ARMED, false) && !p.getBoolean(KEY_WELCOME_SCHEDULED, false)
  }

  fun consumePendingWelcome(context: Context): Pair<String, String>? {
    val p = prefs(context)
    if (!p.getBoolean(KEY_PENDING_WELCOME_ARMED, false) || p.getBoolean(KEY_WELCOME_SCHEDULED, false)) {
      return null
    }
    val name = p.getString(KEY_PENDING_WELCOME_NAME, "") ?: ""
    val loc = p.getString(KEY_PENDING_WELCOME_LOCATION, "") ?: ""
    p.edit().apply {
      putBoolean(KEY_PENDING_WELCOME_ARMED, false)
      putBoolean(KEY_WELCOME_SCHEDULED, true)
      apply()
    }
    return Pair(name, loc)
  }

  fun markWelcomeScheduled(context: Context) {
    prefs(context).edit().apply {
      putBoolean(KEY_PENDING_WELCOME_ARMED, false)
      putBoolean(KEY_WELCOME_SCHEDULED, true)
      apply()
    }
  }
}
