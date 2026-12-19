import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { PermissionsScreen, PERMISSION_STEPS } from '../src/screens/public/PermissionsScreen';

const mockReset = jest.fn();
const mockReqNotif = jest.fn();
const mockReqLocation = jest.fn();
const mockReqFiles = jest.fn();
const mockToastSuccess = jest.fn();
const mockToastInfo = jest.fn();

let mockRouteParams: { steps?: Array<'notifications' | 'location' | 'files'> } = {};

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    reset: mockReset,
  }),
  useRoute: () => ({ params: mockRouteParams }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('../src/context/ThemeContext', () => {
  const { LIGHT_COLORS } = require('../src/theme/colors');
  return {
    useTheme: () => ({ isDark: false, colors: LIGHT_COLORS }),
  };
});

jest.mock('../src/context/ToastContext', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    info: mockToastInfo,
    error: jest.fn(),
    warning: jest.fn(),
    showToast: jest.fn(),
  }),
}));

jest.mock('../src/utils/permissions', () => ({
  requestNotificationPermission: () => mockReqNotif(),
  requestLocationPermission: () => mockReqLocation(),
  requestFileAccessPermission: () => mockReqFiles(),
}));

jest.mock('lucide-react-native', () => {
  const ReactMock = require('react');
  const icon = (name: string) => () => ReactMock.createElement(name);
  return {
    AlertCircle: icon('AlertCircle'),
    Bell: icon('Bell'),
    CheckCircle2: icon('CheckCircle2'),
    FolderOpen: icon('FolderOpen'),
    Info: icon('Info'),
    MapPin: icon('MapPin'),
    ShieldAlert: icon('ShieldAlert'),
  };
});

describe('PermissionsScreen (One-by-one Hardware Permissions)', () => {
  beforeEach(() => {
    mockRouteParams = {};
    mockReset.mockClear();
    mockReqNotif.mockReset().mockResolvedValue({ granted: true, neverAskAgain: false });
    mockReqLocation.mockReset().mockResolvedValue({ granted: true, neverAskAgain: false });
    mockReqFiles.mockReset().mockResolvedValue({ granted: true, neverAskAgain: false });
    mockToastSuccess.mockClear();
    mockToastInfo.mockClear();
  });

  test('asks Notifications, Location, and File Access one by one then resets to MainTabs', async () => {
    expect(PERMISSION_STEPS).toHaveLength(3);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<PermissionsScreen />);
    });

    const getText = () =>
      renderer.root
        .findAllByType(require('react-native').Text)
        .map((n) => n.props.children)
        .flat()
        .join(' ');

    const getAllowBtn = (title: string) =>
      renderer.root.findAll(
        (n) => typeof n.props?.onPress === 'function' && n.props?.title === title
      )[0];

    // Step 1: Notifications
    expect(getText()).toContain('Stay updated with job alerts');
    await act(async () => {
      await getAllowBtn('Allow Notifications').props.onPress();
    });
    expect(mockReqNotif).toHaveBeenCalledTimes(1);
    expect(mockReqLocation).not.toHaveBeenCalled();

    // Step 2: Location
    expect(getText()).toContain('Discover jobs near your city');
    await act(async () => {
      await getAllowBtn('Allow Location').props.onPress();
    });
    expect(mockReqLocation).toHaveBeenCalledTimes(1);
    expect(mockReqFiles).not.toHaveBeenCalled();

    // Step 3: File Access
    expect(getText()).toContain('Access photos & resumes');
    await act(async () => {
      await getAllowBtn('Allow File Access').props.onPress();
    });
    expect(mockReqFiles).toHaveBeenCalledTimes(1);
    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });

    act(() => {
      renderer.unmount();
    });
  });

  test('Skip advances one step at a time and reaches MainTabs after the 3rd permission', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<PermissionsScreen />);
    });

    const findSkip = () =>
      renderer.root.findAll(
        (n) =>
          n.props?.accessibilityLabel === 'Skip permission' &&
          typeof n.props?.onPress === 'function'
      )[0];

    act(() => {
      findSkip().props.onPress();
    });
    expect(mockReset).not.toHaveBeenCalled();

    act(() => {
      findSkip().props.onPress();
    });
    expect(mockReset).not.toHaveBeenCalled();

    act(() => {
      findSkip().props.onPress();
    });
    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });

    act(() => {
      renderer.unmount();
    });
  });

  test('supports Login subset steps (Notifications and File Access only)', async () => {
    mockRouteParams = { steps: ['notifications', 'files'] };
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<PermissionsScreen />);
    });

    const getAllowBtn = (title: string) =>
      renderer.root.findAll(
        (n) => typeof n.props?.onPress === 'function' && n.props?.title === title
      )[0];

    await act(async () => {
      await getAllowBtn('Allow Notifications').props.onPress();
    });
    expect(mockReqNotif).toHaveBeenCalledTimes(1);

    await act(async () => {
      await getAllowBtn('Allow File Access').props.onPress();
    });
    expect(mockReqFiles).toHaveBeenCalledTimes(1);
    expect(mockReqLocation).not.toHaveBeenCalled();
    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });

    act(() => {
      renderer.unmount();
    });
  });
});
