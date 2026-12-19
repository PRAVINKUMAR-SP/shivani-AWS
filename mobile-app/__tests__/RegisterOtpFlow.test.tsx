import React from 'react';
import { Keyboard } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import {
  generateOtp,
  OTP_LENGTH,
  validateIndianPhoneNumber,
} from '../src/components/AuthFormShared';
import { RegisterScreen } from '../src/screens/public/RegisterScreen';
import { OtpVerificationScreen } from '../src/screens/public/OtpVerificationScreen';

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
const mockGoBack = jest.fn();
const mockReset = jest.fn();
const mockToastInfo = jest.fn();
const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();
let mockRouteParams: Record<string, unknown> = {};

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
    replace: mockReplace,
    goBack: mockGoBack,
    reset: mockReset,
    canGoBack: () => true,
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
    info: mockToastInfo,
    success: mockToastSuccess,
    error: mockToastError,
    warning: jest.fn(),
    showToast: jest.fn(),
  }),
}));

jest.mock('lucide-react-native', () => {
  const ReactMock = require('react');
  const icon = (name: string) => () => ReactMock.createElement(name);
  return {
    ArrowRight: icon('ArrowRight'),
    Check: icon('Check'),
    CheckCircle2: icon('CheckCircle2'),
    RotateCcw: icon('RotateCcw'),
    X: icon('X'),
  };
});

describe('Phone -> 4-digit OTP -> Create Profile Registration Flow', () => {
  let dismissSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    dismissSpy = jest.spyOn(Keyboard, 'dismiss').mockImplementation(jest.fn());
    mockNavigate.mockClear();
    mockReplace.mockClear();
    mockGoBack.mockClear();
    mockReset.mockClear();
    mockToastInfo.mockClear();
    mockToastSuccess.mockClear();
    mockToastError.mockClear();
    mockRouteParams = {};
  });

  afterEach(() => {
    dismissSpy.mockRestore();
    jest.useRealTimers();
  });

  test('validates Indian 10-digit mobile numbers and generates different 4-digit OTPs each time', () => {
    expect(OTP_LENGTH).toBe(4);
    expect(validateIndianPhoneNumber('98765')).toBe(
      'Please enter a 10-digit Indian mobile number.'
    );
    expect(validateIndianPhoneNumber('5123456789')).toBe(
      'Indian mobile number must start with 6, 7, 8, or 9.'
    );
    expect(validateIndianPhoneNumber('9876543210')).toBeNull();
    expect(validateIndianPhoneNumber('6012345678')).toBeNull();

    let prev = '';
    for (let i = 0; i < 20; i++) {
      const otp = generateOtp();
      expect(otp).toHaveLength(4);
      expect(/^\d{4}$/.test(otp)).toBe(true);
      expect(otp).not.toBe(prev);
      prev = otp;
    }
  });

  test('RegisterScreen hides Browse Jobs, dismisses keyboard on 10th digit, and shows top OTP notification', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<RegisterScreen />);
    });

    const treeText = renderer.root
      .findAllByType(require('react-native').Text)
      .map((n) => n.props.children)
      .flat()
      .join(' ');
    expect(treeText).not.toContain('Browse Jobs');
    expect(treeText).not.toContain('Step 1 of 3');

    const phoneInput = renderer.root.findByProps({
      accessibilityLabel: 'Indian mobile number',
    });
    const sendBtn = renderer.root.findAll(
      (n) => typeof n.props?.onPress === 'function' && n.props?.title === 'Send OTP'
    )[0];

    // Partial number does not dismiss keyboard or navigate
    act(() => {
      phoneInput.props.onChangeText('98765');
    });
    expect(dismissSpy).not.toHaveBeenCalled();

    act(() => {
      sendBtn.props.onPress();
    });
    expect(mockNavigate).not.toHaveBeenCalled();

    // Entering 10th digit auto-dismisses keyboard
    dismissSpy.mockClear();
    act(() => {
      phoneInput.props.onChangeText('9876543210');
    });
    expect(dismissSpy).toHaveBeenCalledTimes(1);

    act(() => {
      sendBtn.props.onPress();
    });

    expect(mockToastInfo).toHaveBeenCalledTimes(1);
    const [msg, opts] = mockToastInfo.mock.calls[0];
    expect(opts.title).toBe('Messages • Shivani Technologies');
    expect(opts.otpCode).toMatch(/^\d{4}$/);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    const [screenName, params] = mockNavigate.mock.calls[0];
    expect(screenName).toBe('OtpVerification');
    expect(params.phoneNo).toBe('9876543210');
    expect(params.initialOtp).toBe(opts.otpCode);
    expect(msg).toContain(params.initialOtp);

    act(() => {
      renderer.unmount();
    });
  });

  test('OtpVerificationScreen validates 4-digit code, dismisses keyboard on 4th digit, and moves to CreateProfile', () => {
    mockRouteParams = { phoneNo: '9876543210', initialOtp: '4829' };
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<OtpVerificationScreen />);
    });

    const otpInput = renderer.root.findByProps({
      accessibilityLabel: 'OTP code input',
    });
    const verifyBtn = renderer.root.findAll(
      (n) => typeof n.props?.onPress === 'function' && n.props?.title === 'Verify & Continue'
    )[0];

    // Wrong 4-digit OTP
    act(() => {
      otpInput.props.onChangeText('1111');
    });
    expect(dismissSpy).toHaveBeenCalledTimes(1);
    act(() => {
      verifyBtn.props.onPress();
    });
    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();

    // Valid 4-digit OTP
    act(() => {
      otpInput.props.onChangeText('4829');
    });
    act(() => {
      verifyBtn.props.onPress();
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Mobile number verified!');
    expect(mockReplace).toHaveBeenCalledWith('CreateProfile', { phoneNo: '9876543210' });

    act(() => {
      renderer.unmount();
    });
  });
});
