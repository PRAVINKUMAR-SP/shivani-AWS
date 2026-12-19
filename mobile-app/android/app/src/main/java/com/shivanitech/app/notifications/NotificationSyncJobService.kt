package com.shivanitech.app.notifications

import android.app.job.JobParameters
import android.app.job.JobService
import android.content.Context
import android.os.PowerManager
import java.util.concurrent.Executors

class NotificationSyncJobService : JobService() {

  companion object {
    private val executor = Executors.newSingleThreadExecutor()
  }

  override fun onStartJob(params: JobParameters?): Boolean {
    val appCtx = applicationContext
    executor.execute {
      val pm = appCtx.getSystemService(Context.POWER_SERVICE) as? PowerManager
      val wakeLock = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ShivaniTech:JobSync")?.apply {
        setReferenceCounted(false)
        acquire(45_000L)
      }
      try {
        NotificationScheduler.syncAndNotifyNow(appCtx)
        NotificationScheduler.scheduleOneShotFallbackJob(appCtx)
      } finally {
        try {
          if (wakeLock?.isHeld == true) {
            wakeLock.release()
          }
        } catch (_: Exception) {
        }
        jobFinished(params, false)
      }
    }
    return true
  }

  override fun onStopJob(params: JobParameters?): Boolean = true
}
