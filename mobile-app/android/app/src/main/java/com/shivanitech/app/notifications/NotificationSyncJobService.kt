package com.shivanitech.app.notifications

import android.app.job.JobParameters
import android.app.job.JobService
import java.util.concurrent.Executors

class NotificationSyncJobService : JobService() {

  companion object {
    private val executor = Executors.newSingleThreadExecutor()
  }

  override fun onStartJob(params: JobParameters?): Boolean {
    val appCtx = applicationContext
    executor.execute {
      try {
        NotificationScheduler.syncAndNotifyNow(appCtx)
      } finally {
        jobFinished(params, false)
      }
    }
    return true
  }

  override fun onStopJob(params: JobParameters?): Boolean = true
}
