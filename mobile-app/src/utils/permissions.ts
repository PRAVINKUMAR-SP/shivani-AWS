import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

export type PermissionKey = 'notifications' | 'location' | 'files';

export interface HardwarePermissionState {
  notifications: boolean;
  location: boolean;
  files: boolean;
}

function getAndroidApiLevel(): number {
  if (Platform.OS !== 'android') {
    return 0;
  }
  return typeof Platform.Version === 'number'
    ? Platform.Version
    : parseInt(String(Platform.Version), 10) || 0;
}

export function getFileAccessPermission() {
  const api = getAndroidApiLevel();
  return api >= 33
    ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
    : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
}

export async function checkHardwarePermissions(): Promise<HardwarePermissionState> {
  if (Platform.OS !== 'android') {
    return { notifications: true, location: true, files: true };
  }

  const api = getAndroidApiLevel();
  const [notifOk, fineOk, coarseOk, filesOk] = await Promise.all([
    api >= 33
      ? PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
      : Promise.resolve(true),
    PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION),
    PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION),
    PermissionsAndroid.check(getFileAccessPermission()),
  ]);

  return {
    notifications: notifOk,
    location: fineOk || coarseOk,
    files: filesOk,
  };
}

export async function requestAllProfileHardwarePermissions(): Promise<{
  state: HardwarePermissionState;
  neverAskAgain: boolean;
}> {
  if (Platform.OS !== 'android') {
    return {
      state: { notifications: true, location: true, files: true },
      neverAskAgain: false,
    };
  }

  const api = getAndroidApiLevel();
  const toRequest: Array<
    (typeof PermissionsAndroid.PERMISSIONS)[keyof typeof PermissionsAndroid.PERMISSIONS]
  > = [
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    getFileAccessPermission(),
  ];

  if (api >= 33) {
    toRequest.unshift(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  }

  const results = await PermissionsAndroid.requestMultiple(toRequest);
  const NEVER = PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
  const GRANTED = PermissionsAndroid.RESULTS.GRANTED;

  const notifications =
    api >= 33 ? results[PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS] === GRANTED : true;
  const location =
    results[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === GRANTED ||
    results[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === GRANTED;
  const files = results[getFileAccessPermission()] === GRANTED;

  const neverAskAgain = Object.values(results).some((status) => status === NEVER);

  return {
    state: { notifications, location, files },
    neverAskAgain,
  };
}

export async function requestNotificationPermission(): Promise<{
  granted: boolean;
  neverAskAgain: boolean;
}> {
  if (Platform.OS !== 'android' || getAndroidApiLevel() < 33) {
    return { granted: true, neverAskAgain: false };
  }
  const status = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    {
      title: 'Notification Permission',
      message: 'Allow Shivani Technologies to notify you about job matches and application updates.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    }
  );
  return {
    granted: status === PermissionsAndroid.RESULTS.GRANTED,
    neverAskAgain: status === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
  };
}

export async function requestLocationPermission(): Promise<{
  granted: boolean;
  neverAskAgain: boolean;
}> {
  if (Platform.OS !== 'android') {
    return { granted: true, neverAskAgain: false };
  }
  const results = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
  ]);
  const GRANTED = PermissionsAndroid.RESULTS.GRANTED;
  const NEVER = PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
  const granted =
    results[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === GRANTED ||
    results[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === GRANTED;
  const neverAskAgain =
    results[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === NEVER ||
    results[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === NEVER;
  return { granted, neverAskAgain };
}

export async function requestFileAccessPermission(): Promise<{
  granted: boolean;
  neverAskAgain: boolean;
}> {
  if (Platform.OS !== 'android') {
    return { granted: true, neverAskAgain: false };
  }
  const perm = getFileAccessPermission();
  const status = await PermissionsAndroid.request(perm, {
    title: 'File & Media Access',
    message: 'Allow file access to choose your profile picture and resume document.',
    buttonPositive: 'Allow',
    buttonNegative: 'Cancel',
  });
  return {
    granted: status === PermissionsAndroid.RESULTS.GRANTED,
    neverAskAgain: status === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
  };
}

export async function detectHardwareCity(): Promise<string> {
  if (Platform.OS !== 'android' || !NativeModules.DeviceLocation?.getCurrentCity) {
    throw new Error('Location detection is only available on Android devices.');
  }
  return NativeModules.DeviceLocation.getCurrentCity();
}
