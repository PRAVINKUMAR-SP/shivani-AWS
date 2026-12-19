package com.shivanitech.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Address
import android.location.Geocoder
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.Locale
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class DeviceLocationModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  private val executor = Executors.newSingleThreadExecutor()

  override fun getName(): String = "DeviceLocation"

  @SuppressLint("MissingPermission")
  @ReactMethod
  fun getCurrentCity(promise: Promise) {
    val context = reactApplicationContext
    val hasFine =
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
    val hasCoarse =
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED

    if (!hasFine && !hasCoarse) {
      promise.reject("PERMISSION_DENIED", "Location permission is required.")
      return
    }

    val locationManager =
        context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
    if (locationManager == null) {
      promise.reject("UNAVAILABLE", "Location service is unavailable.")
      return
    }

    val providers = listOf(
        LocationManager.GPS_PROVIDER,
        LocationManager.NETWORK_PROVIDER,
        LocationManager.PASSIVE_PROVIDER
    ).filter {
      try {
        locationManager.isProviderEnabled(it)
      } catch (_: Exception) {
        false
      }
    }

    val lastBest = providers
        .mapNotNull { provider ->
          try {
            locationManager.getLastKnownLocation(provider)
          } catch (_: Exception) {
            null
          }
        }
        .maxByOrNull { it.time }

    val twoMinutesMs = 2 * 60 * 1000L
    if (lastBest != null && System.currentTimeMillis() - lastBest.time <= twoMinutesMs) {
      resolveAddress(lastBest, promise)
      return
    }

    val activeProvider = when {
      providers.contains(LocationManager.GPS_PROVIDER) -> LocationManager.GPS_PROVIDER
      providers.contains(LocationManager.NETWORK_PROVIDER) -> LocationManager.NETWORK_PROVIDER
      else -> null
    }

    if (activeProvider == null) {
      if (lastBest != null) {
        resolveAddress(lastBest, promise)
      } else {
        promise.reject("LOCATION_DISABLED", "Please enable GPS / Location on your phone.")
      }
      return
    }

    val settled = AtomicBoolean(false)
    val mainHandler = Handler(Looper.getMainLooper())

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val cancellationSignal = CancellationSignal()
      mainHandler.postDelayed(
          {
            if (settled.compareAndSet(false, true)) {
              cancellationSignal.cancel()
              if (lastBest != null) {
                resolveAddress(lastBest, promise)
              } else {
                promise.reject("TIMEOUT", "Could not detect current location.")
              }
            }
          },
          6000L,
      )
      try {
        locationManager.getCurrentLocation(
            activeProvider,
            cancellationSignal,
            executor,
        ) { location ->
          if (settled.compareAndSet(false, true)) {
            mainHandler.removeCallbacksAndMessages(null)
            if (location != null) {
              resolveAddress(location, promise)
            } else if (lastBest != null) {
              resolveAddress(lastBest, promise)
            } else {
              promise.reject("UNAVAILABLE", "Unable to read GPS location.")
            }
          }
        }
      } catch (e: Exception) {
        if (settled.compareAndSet(false, true)) {
          if (lastBest != null) {
            resolveAddress(lastBest, promise)
          } else {
            promise.reject("ERROR", e.message)
          }
        }
      }
    } else {
      @Suppress("DEPRECATION")
      val listener =
          object : LocationListener {
            override fun onLocationChanged(location: Location) {
              if (settled.compareAndSet(false, true)) {
                mainHandler.removeCallbacksAndMessages(null)
                locationManager.removeUpdates(this)
                resolveAddress(location, promise)
              }
            }

            @Deprecated("Deprecated in Android")
            override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
          }

      mainHandler.postDelayed(
          {
            if (settled.compareAndSet(false, true)) {
              locationManager.removeUpdates(listener)
              if (lastBest != null) {
                resolveAddress(lastBest, promise)
              } else {
                promise.reject("TIMEOUT", "Could not detect current location.")
              }
            }
          },
          6000L,
      )

      try {
        @Suppress("DEPRECATION")
        locationManager.requestSingleUpdate(activeProvider, listener, Looper.getMainLooper())
      } catch (e: Exception) {
        if (settled.compareAndSet(false, true)) {
          if (lastBest != null) {
            resolveAddress(lastBest, promise)
          } else {
            promise.reject("ERROR", e.message)
          }
        }
      }
    }
  }

  private fun formatAddress(address: Address?, location: Location): String {
    if (address != null) {
      val city = address.locality ?: address.subAdminArea ?: address.featureName
      val state = address.adminArea
      val parts = listOfNotNull(city, state).map { it.trim() }.filter { it.isNotEmpty() }.distinct()
      if (parts.isNotEmpty()) {
        return parts.joinToString(", ")
      }
    }
    return String.format(Locale.US, "%.4f, %.4f", location.latitude, location.longitude)
  }

  private fun resolveAddress(location: Location, promise: Promise) {
    if (!Geocoder.isPresent()) {
      promise.resolve(formatAddress(null, location))
      return
    }
    val geocoder = Geocoder(reactApplicationContext, Locale.getDefault())
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      geocoder.getFromLocation(
          location.latitude,
          location.longitude,
          1,
          object : Geocoder.GeocodeListener {
            override fun onGeocode(addresses: MutableList<Address>) {
              promise.resolve(formatAddress(addresses.firstOrNull(), location))
            }

            override fun onError(errorMessage: String?) {
              promise.resolve(formatAddress(null, location))
            }
          },
      )
    } else {
      executor.execute {
        try {
          @Suppress("DEPRECATION")
          val addresses = geocoder.getFromLocation(location.latitude, location.longitude, 1)
          promise.resolve(formatAddress(addresses?.firstOrNull(), location))
        } catch (_: Exception) {
          promise.resolve(formatAddress(null, location))
        }
      }
    }
  }
}
