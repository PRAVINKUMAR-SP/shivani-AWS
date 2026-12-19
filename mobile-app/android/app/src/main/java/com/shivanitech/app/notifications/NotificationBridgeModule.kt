package com.shivanitech.app.notifications

import android.content.Intent
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.util.concurrent.Executors

class NotificationBridgeModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  companion object {
    private val syncExecutor = Executors.newSingleThreadExecutor()

    @Volatile
    private var moduleInstance: NotificationBridgeModule? = null

    @Volatile
    private var pendingClickData: Map<String, Any>? = null

    fun extractClickPayload(intent: Intent?): Map<String, Any>? {
      if (intent == null || !intent.getBooleanExtra(NotificationHelper.EXTRA_FROM_NOTIFICATION, false)) {
        return null
      }
      return mapOf(
          "targetScreen" to (intent.getStringExtra(NotificationHelper.EXTRA_TARGET_SCREEN) ?: "Home"),
          "type" to (intent.getStringExtra(NotificationHelper.EXTRA_TYPE) ?: ""),
          "jobId" to intent.getLongExtra(NotificationHelper.EXTRA_JOB_ID, 0L).toDouble(),
          "notificationId" to intent.getLongExtra(NotificationHelper.EXTRA_NOTIFICATION_ID, 0L).toDouble(),
          "title" to (intent.getStringExtra(NotificationHelper.EXTRA_TITLE) ?: ""),
          "body" to (intent.getStringExtra(NotificationHelper.EXTRA_BODY) ?: "")
      )
    }

    fun handleLaunchOrNewIntent(intent: Intent?) {
      val payload = extractClickPayload(intent) ?: return
      pendingClickData = payload
      moduleInstance?.emitClickEvent(payload)
    }

    private fun toWritableMap(map: Map<String, Any>): WritableMap {
      return Arguments.createMap().apply {
        putString("targetScreen", map["targetScreen"] as? String ?: "Home")
        putString("type", map["type"] as? String ?: "")
        putDouble("jobId", map["jobId"] as? Double ?: 0.0)
        putDouble("notificationId", map["notificationId"] as? Double ?: 0.0)
        putString("title", map["title"] as? String ?: "")
        putString("body", map["body"] as? String ?: "")
      }
    }
  }

  init {
    moduleInstance = this
  }

  override fun getName(): String = "ShivaniNotifications"

  private fun emitClickEvent(payload: Map<String, Any>) {
    try {
      if (reactApplicationContext.hasActiveReactInstance()) {
        reactApplicationContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit("ShivaniNotificationClicked", toWritableMap(payload))
      }
    } catch (_: Exception) {
    }
  }

  @ReactMethod
  fun getInitialNotificationClick(promise: Promise) {
    val payload = pendingClickData
    if (payload != null) {
      pendingClickData = null
      promise.resolve(toWritableMap(payload))
    } else {
      promise.resolve(null)
    }
  }

  @ReactMethod
  fun clearPendingClick() {
    pendingClickData = null
  }

  @ReactMethod
  fun syncSession(
      token: String?,
      email: String?,
      name: String?,
      role: String?,
      jobRole: String?,
      location: String?
  ) {
    val ctx = reactApplicationContext
    NotificationStore.saveSession(ctx, token, email, name, role, jobRole, location)
    NotificationScheduler.scheduleAllPeriodicWork(ctx)
    if (NotificationStore.getLastSeenJobId(ctx) == 0L) {
      syncExecutor.execute {
        try {
          NotificationScheduler.syncAndNotifyNow(ctx)
        } catch (_: Exception) {
        }
      }
    }
  }

  @ReactMethod
  fun clearSession() {
    NotificationStore.clearSession(reactApplicationContext)
  }

  @ReactMethod
  fun armPendingWelcome(name: String, location: String) {
    NotificationStore.armPendingWelcome(reactApplicationContext, name, location)
  }

  @ReactMethod
  fun scheduleWelcomeAfterDelay(name: String, location: String, delayMs: Double) {
    val delay = delayMs.toLong().coerceAtLeast(1000L)
    NotificationScheduler.scheduleWelcomeAlarm(reactApplicationContext, name, location, delay)
  }

  @ReactMethod
  fun setDigestSchedules(dailyEnabled: Boolean, weeklyEnabled: Boolean, monthlyEnabled: Boolean, promise: Promise) {
    val ctx = reactApplicationContext
    NotificationStore.setSchedules(ctx, dailyEnabled, weeklyEnabled, monthlyEnabled)
    NotificationScheduler.rescheduleDigestAlarms(ctx)
    promise.resolve(
        Arguments.createMap().apply {
          putBoolean("daily", NotificationStore.isDailyEnabled(ctx))
          putBoolean("weekly", NotificationStore.isWeeklyEnabled(ctx))
          putBoolean("monthly", NotificationStore.isMonthlyEnabled(ctx))
        }
    )
  }

  @ReactMethod
  fun getDigestSchedules(promise: Promise) {
    val ctx = reactApplicationContext
    promise.resolve(
        Arguments.createMap().apply {
          putBoolean("daily", NotificationStore.isDailyEnabled(ctx))
          putBoolean("weekly", NotificationStore.isWeeklyEnabled(ctx))
          putBoolean("monthly", NotificationStore.isMonthlyEnabled(ctx))
        }
    )
  }

  @ReactMethod
  fun updateLastSeenIds(lastNotificationId: Double, lastJobId: Double) {
    val ctx = reactApplicationContext
    if (lastNotificationId > 0) {
      NotificationStore.setLastSeenNotificationId(ctx, lastNotificationId.toLong())
    }
    if (lastJobId > 0) {
      NotificationStore.setLastSeenJobId(ctx, lastJobId.toLong())
    }
  }

  @ReactMethod
  fun showLocalNotification(
      title: String,
      body: String,
      category: String,
      type: String,
      targetScreen: String,
      jobId: Double,
      backendNotificationId: Double
  ) {
    NotificationHelper.showNotification(
        context = reactApplicationContext,
        displayId = NotificationScheduler.nextDisplayId(backendNotificationId.toLong()),
        title = title,
        body = body,
        category = category,
        type = type,
        targetScreen = targetScreen,
        jobId = jobId.toLong(),
        backendNotificationId = backendNotificationId.toLong()
    )
  }

  @ReactMethod
  fun scheduleDelayedNotification(
      title: String,
      body: String,
      category: String,
      targetScreen: String,
      delayMs: Double
  ) {
    val delay = delayMs.toLong().coerceAtLeast(1000L)
    NotificationScheduler.scheduleDelayedCustomAlarm(
        context = reactApplicationContext,
        title = title,
        body = body,
        category = category,
        targetScreen = targetScreen,
        delayMs = delay
    )
  }

  @ReactMethod
  fun syncNotificationsNow(promise: Promise) {
    val ctx = reactApplicationContext
    syncExecutor.execute {
      try {
        val summary = NotificationScheduler.syncAndNotifyNow(ctx)
        promise.resolve(summary.syncedNotifications)
      } catch (e: Exception) {
        promise.reject("SYNC_ERROR", e.message, e)
      }
    }
  }

  @ReactMethod
  fun getReliabilityStatus(promise: Promise) {
    val ctx = reactApplicationContext
    promise.resolve(
        Arguments.createMap().apply {
          putBoolean("notificationsEnabled", NotificationHelper.hasNotificationPermission(ctx))
          putBoolean("batteryUnrestricted", NotificationHelper.isBatteryOptimizationIgnored(ctx))
          putBoolean("exactAlarmsAllowed", NotificationHelper.canScheduleExactAlarms(ctx))
        }
    )
  }

  @ReactMethod
  fun openReliabilitySettings() {
    NotificationHelper.openReliabilitySettings(reactApplicationContext)
  }
}
