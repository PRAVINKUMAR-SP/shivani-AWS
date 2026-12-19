import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import {
  resolveNotificationCategory,
  resolveNotificationTitle,
  resolveNotificationTargetScreen,
} from '../src/utils/notifications';
import { NotificationsScreen } from '../src/screens/seeker/NotificationsScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockApiGet = jest.fn();
const mockApiPut = jest.fn();

jest.mock('@react-navigation/native', () => {
  const ReactMock = require('react');
  return {
    NavigationContext: ReactMock.createContext({
      navigate: (...args: unknown[]) => mockNavigate(...args),
      goBack: () => mockGoBack(),
    }),
    useNavigation: () => ({
      navigate: (...args: unknown[]) => mockNavigate(...args),
      goBack: () => mockGoBack(),
    }),
    useFocusEffect: (cb: () => void) => {
      ReactMock.useEffect(() => cb(), [cb]);
    },
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('../src/context/ThemeContext', () => {
  const { LIGHT_COLORS } = require('../src/theme/colors');
  return {
    useTheme: () => ({ isDark: false, colors: LIGHT_COLORS }),
  };
});

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { email: 'pravin@example.com', role: 'SEEKER', name: 'Pravin' },
    logout: jest.fn(),
  }),
}));

const mockToast = {
  success: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
  warning: jest.fn(),
  showToast: jest.fn(),
};

jest.mock('../src/context/ToastContext', () => ({
  useToast: () => mockToast,
}));

jest.mock('../src/config/api', () => ({
  apiClient: {
    get: (...args: unknown[]) => mockApiGet(...args),
    put: (...args: unknown[]) => mockApiPut(...args),
  },
}));

jest.mock('lucide-react-native', () => {
  const ReactMock = require('react');
  const icon = (name: string) => () => ReactMock.createElement(name);
  return {
    Bell: icon('Bell'),
    ArrowLeft: icon('ArrowLeft'),
    Menu: icon('Menu'),
    X: icon('X'),
    Home: icon('Home'),
    Briefcase: icon('Briefcase'),
    Building2: icon('Building2'),
    Award: icon('Award'),
    Wrench: icon('Wrench'),
    IndianRupee: icon('IndianRupee'),
    PhoneCall: icon('PhoneCall'),
    FileText: icon('FileText'),
    Bookmark: icon('Bookmark'),
    User: icon('User'),
    Globe: icon('Globe'),
    LogOut: icon('LogOut'),
    LogIn: icon('LogIn'),
    ChevronRight: icon('ChevronRight'),
    CheckCheck: icon('CheckCheck'),
    Shield: icon('Shield'),
    CalendarClock: icon('CalendarClock'),
    Sparkles: icon('Sparkles'),
    Volume2: icon('Volume2'),
    SlidersHorizontal: icon('SlidersHorizontal'),
    ChevronDown: icon('ChevronDown'),
  };
});

describe('Notifications subsystem & NotificationsScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockNavigate.mockClear();
    mockGoBack.mockClear();
    mockApiGet.mockReset();
    mockApiPut.mockReset();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  test('resolves distinct sound categories, titles, and click routes', () => {
    expect(resolveNotificationCategory('WELCOME')).toBe('welcome');
    expect(resolveNotificationCategory('NEW_JOB')).toBe('job');
    expect(resolveNotificationCategory('STATUS_UPDATE')).toBe('status');
    expect(resolveNotificationCategory('ADMIN_NEW_USER')).toBe('admin');
    expect(resolveNotificationCategory('ADMIN_USER_TEST')).toBe('admin');
    expect(resolveNotificationCategory('WEEKLY_DIGEST')).toBe('digest');

    expect(
      resolveNotificationTitle({
        id: 1,
        message: 'Shortlisted',
        type: 'STATUS_UPDATE',
        read: false,
      })
    ).toBe('Application Status Updated');

    expect(
      resolveNotificationTargetScreen({
        id: 2,
        message: 'New role',
        type: 'NEW_JOB',
        jobId: 44,
        read: false,
      })
    ).toBe('JobDetails');

    expect(
      resolveNotificationTargetScreen({
        id: 3,
        message: 'Applied',
        type: 'APPLICATION_SUBMITTED',
        read: false,
      })
    ).toBe('Track');
  });

  test('renders notifications with categories, opens target screen on tap, and toggles daily/weekly/monthly schedules', async () => {
    mockApiGet.mockResolvedValue({
      data: [
        {
          id: 11,
          title: 'Shortlisted: Java Engineer',
          message: 'CloudCorp shortlisted your application.',
          type: 'STATUS_UPDATE',
          targetScreen: 'Track',
          soundKey: 'status',
          read: false,
        },
      ],
    });
    mockApiPut.mockResolvedValue({ data: {} });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<NotificationsScreen />);
    });

    const prefsBtn = renderer.root.findAll(
      (n) =>
        n.props?.accessibilityLabel === 'Notification schedules and sound settings' &&
        typeof n.props?.onPress === 'function'
    )[0];

    await act(async () => {
      prefsBtn.props.onPress();
    });

    const allTexts = renderer.root
      .findAllByType(require('react-native').Text)
      .map((n) => (Array.isArray(n.props.children) ? n.props.children.join('') : String(n.props.children ?? '')))
      .join(' ');
    expect(allTexts).toContain('Daily Notification');
    expect(allTexts).toContain('Weekly Notification');
    expect(allTexts).toContain('Monthly Notification');
    expect(allTexts).toContain('Shortlisted: Java Engineer');

    // Tapping notification marks as read and routes to Track tab
    const notifCard = renderer.root.findAll(
      (n) =>
        typeof n.props?.onPress === 'function' &&
        n.findAllByType(require('react-native').Text).some(
          (t) => t.props.children === 'Shortlisted: Java Engineer'
        )
    )[0];
    await act(async () => {
      notifCard.props.onPress();
    });

    expect(mockApiPut).toHaveBeenCalledWith('/api/seeker/notifications/11/read');
    expect(mockNavigate).toHaveBeenCalledWith('MainTabs', { screen: 'Track' });

    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    act(() => {
      renderer.unmount();
    });
  });
});
