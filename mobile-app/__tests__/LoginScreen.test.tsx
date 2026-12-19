import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { LoginScreen } from '../src/screens/public/LoginScreen';

const mockReset = jest.fn();
const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockLogin = jest.fn();
const mockForgotPassword = jest.fn();
const mockCheckPermissions = jest.fn();
const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    reset: mockReset,
    navigate: mockNavigate,
    goBack: mockGoBack,
    canGoBack: () => true,
  }),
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

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    login: (...args: unknown[]) => mockLogin(...args),
    forgotPassword: (...args: unknown[]) => mockForgotPassword(...args),
  }),
}));

jest.mock('../src/context/ToastContext', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    info: jest.fn(),
    warning: jest.fn(),
    showToast: jest.fn(),
  }),
}));

jest.mock('../src/utils/permissions', () => ({
  checkHardwarePermissions: () => mockCheckPermissions(),
}));

jest.mock('lucide-react-native', () => {
  const ReactMock = require('react');
  const icon = (name: string) => () => ReactMock.createElement(name);
  return {
    AlertCircle: icon('AlertCircle'),
    ArrowLeft: icon('ArrowLeft'),
    CheckCircle2: icon('CheckCircle2'),
    Eye: icon('Eye'),
    EyeOff: icon('EyeOff'),
    Info: icon('Info'),
    Lock: icon('Lock'),
    Mail: icon('Mail'),
    ShieldAlert: icon('ShieldAlert'),
  };
});

describe('LoginScreen', () => {
  beforeEach(() => {
    mockReset.mockClear();
    mockNavigate.mockClear();
    mockGoBack.mockClear();
    mockLogin.mockReset();
    mockForgotPassword.mockReset();
    mockCheckPermissions.mockReset();
    mockToastSuccess.mockClear();
    mockToastError.mockClear();
  });

  test('logs in seeker and requests missing notification and file permissions', async () => {
    mockLogin.mockResolvedValue({ token: 'jwt', role: 'SEEKER', name: 'Pravin' });
    mockCheckPermissions.mockResolvedValue({
      notifications: false,
      location: true,
      files: false,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<LoginScreen />);
    });

    const inputs = renderer.root.findAllByType(require('react-native').TextInput);
    const emailInput = inputs.find((i) => i.props.placeholder === 'you@example.com')!;
    const passInput = inputs.find((i) => i.props.placeholder === 'Enter your password')!;

    act(() => {
      emailInput.props.onChangeText('pravin@example.com');
      passInput.props.onChangeText('Pass@123');
    });

    const signInBtn = renderer.root.findAll(
      (n) => typeof n.props?.onPress === 'function' && n.props?.title === 'Sign In'
    )[0];

    await act(async () => {
      await signInBtn.props.onPress();
    });

    expect(mockLogin).toHaveBeenCalledWith('pravin@example.com', 'Pass@123');
    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [
        {
          name: 'Permissions',
          params: { steps: ['notifications', 'files'] },
        },
      ],
    });

    act(() => {
      renderer.unmount();
    });
  });

  test('navigates straight to MainTabs when notification and file permissions are already granted', async () => {
    mockLogin.mockResolvedValue({ token: 'jwt', role: 'SEEKER', name: 'Pravin' });
    mockCheckPermissions.mockResolvedValue({
      notifications: true,
      location: false,
      files: true,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<LoginScreen />);
    });

    const inputs = renderer.root.findAllByType(require('react-native').TextInput);
    act(() => {
      inputs[0].props.onChangeText('pravin@example.com');
      inputs[1].props.onChangeText('Pass@123');
    });

    const signInBtn = renderer.root.findAll(
      (n) => typeof n.props?.onPress === 'function' && n.props?.title === 'Sign In'
    )[0];

    await act(async () => {
      await signInBtn.props.onPress();
    });

    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });

    act(() => {
      renderer.unmount();
    });
  });

  test('allows ADMIN account to sign in as Job Seeker and blocks EMPLOYER', async () => {
    mockLogin.mockResolvedValueOnce({ token: 'admin-jwt', role: 'ADMIN', name: 'Pravinkumar' });
    mockCheckPermissions.mockResolvedValue({
      notifications: true,
      location: true,
      files: true,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<LoginScreen />);
    });

    const inputs = renderer.root.findAllByType(require('react-native').TextInput);
    act(() => {
      inputs[0].props.onChangeText('pravin007ptk@gmail.com');
      inputs[1].props.onChangeText('Pravin007@');
    });

    const signInBtn = renderer.root.findAll(
      (n) => typeof n.props?.onPress === 'function' && n.props?.title === 'Sign In'
    )[0];

    await act(async () => {
      await signInBtn.props.onPress();
    });

    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });

    mockReset.mockClear();
    mockLogin.mockResolvedValueOnce({ portalBlocked: true, actualRole: 'EMPLOYER' });

    await act(async () => {
      await signInBtn.props.onPress();
    });

    const allText = renderer.root
      .findAllByType(require('react-native').Text)
      .map((n) => n.props.children)
      .flat()
      .join(' ');
    expect(allText).toContain('Job Seeker App Only');
    expect(mockReset).not.toHaveBeenCalled();

    act(() => {
      renderer.unmount();
    });
  });
});
