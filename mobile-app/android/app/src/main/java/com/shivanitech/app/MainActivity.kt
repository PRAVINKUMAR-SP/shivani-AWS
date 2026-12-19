package com.shivanitech.app

import android.content.Intent
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.shivanitech.app.notifications.NotificationBridgeModule
import com.shivanitech.app.notifications.NotificationHelper
import com.shivanitech.app.notifications.NotificationScheduler
import com.shivanitech.app.notifications.NotificationStore

class MainActivity : ReactActivity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    NotificationBridgeModule.handleLaunchOrNewIntent(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    NotificationBridgeModule.handleLaunchOrNewIntent(intent)
  }

  override fun onStop() {
    super.onStop()
    if (NotificationHelper.hasNotificationPermission(this)) {
      val pendingWelcome = NotificationStore.consumePendingWelcome(this)
      if (pendingWelcome != null) {
        NotificationScheduler.scheduleWelcomeAlarm(
            context = this,
            name = pendingWelcome.first,
            location = pendingWelcome.second,
            delayMs = 10_000L
        )
      }
    }
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "ShivaniTech"

  /**
   * Returns the instance of the [ReactActivityDelegate].
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName)
}
