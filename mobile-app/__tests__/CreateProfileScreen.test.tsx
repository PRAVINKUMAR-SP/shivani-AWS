import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { validateRegisterFields } from '../src/components/AuthFormShared';
import { CreateProfileScreen } from '../src/screens/public/CreateProfileScreen';

const mockReset = jest.fn();
const mockReplace = jest.fn();
const mockNavigate = jest.fn();
const mockRegister = jest.fn();
const mockLogin = jest.fn();
const mockUpdateLocalUser = jest.fn();
const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();
const mockToastWarning = jest.fn();
const mockToastInfo = jest.fn();
const mockApiGet = jest.fn();
const mockApiPut = jest.fn();
const mockPickResumeFile = jest.fn();
const mockUploadResumeFile = jest.fn();
const mockUploadSignupProfilePhoto = jest.fn();
const mockUploadSignupResume = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    reset: mockReset,
    replace: mockReplace,
    navigate: mockNavigate,
  }),
  useRoute: () => ({
    params: { phoneNo: '9876543210' },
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
    register: mockRegister,
    login: mockLogin,
    updateLocalUser: mockUpdateLocalUser,
  }),
}));

jest.mock('../src/context/ToastContext', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    warning: mockToastWarning,
    info: mockToastInfo,
    showToast: jest.fn(),
  }),
}));

jest.mock('../src/config/api', () => ({
  apiClient: {
    get: (...args: unknown[]) => mockApiGet(...args),
    put: (...args: unknown[]) => mockApiPut(...args),
  },
}));

jest.mock('../src/utils/uploads', () => ({
  pickProfilePhotoAsset: jest.fn(async () => ({ cancelled: true })),
  uploadProfilePhotoAsset: jest.fn(async () => '/uploads/profiles/pic.jpg'),
  uploadSignupProfilePhoto: (...args: unknown[]) => mockUploadSignupProfilePhoto(...args),
  pickResumeFile: () => mockPickResumeFile(),
  uploadResumeFile: (...args: unknown[]) => mockUploadResumeFile(...args),
  uploadSignupResume: (...args: unknown[]) => mockUploadSignupResume(...args),
}));

jest.mock('lucide-react-native', () => {
  const ReactMock = require('react');
  const icon = (name: string) => () => ReactMock.createElement(name);
  return {
    AlertCircle: icon('AlertCircle'),
    Camera: icon('Camera'),
    Check: icon('Check'),
    CheckCircle2: icon('CheckCircle2'),
    Eye: icon('Eye'),
    EyeOff: icon('EyeOff'),
    FileText: icon('FileText'),
    Info: icon('Info'),
    Lock: icon('Lock'),
    Mail: icon('Mail'),
    MapPin: icon('MapPin'),
    ShieldAlert: icon('ShieldAlert'),
    Upload: icon('Upload'),
    User: icon('User'),
    X: icon('X'),
  };
});

describe('CreateProfileScreen (Job Seeker Only)', () => {
  beforeEach(() => {
    mockReset.mockClear();
    mockReplace.mockClear();
    mockNavigate.mockClear();
    mockRegister.mockReset();
    mockLogin.mockReset();
    mockUpdateLocalUser.mockClear();
    mockToastSuccess.mockClear();
    mockToastError.mockClear();
    mockToastWarning.mockClear();
    mockToastInfo.mockClear();
    mockApiGet.mockReset();
    mockApiPut.mockReset();
    mockPickResumeFile.mockReset();
    mockUploadResumeFile.mockReset();
    mockUploadSignupProfilePhoto.mockReset();
    mockUploadSignupResume.mockReset();
  });

  test('validates email format, password rules, confirm password match, and manual location', () => {
    expect(
      validateRegisterFields({
        name: 'Pravin Kumar',
        phoneNo: '9876543210',
        email: 'invalid-email',
        password: 'Password@1',
        confirmPassword: 'Password@1',
        location: 'Chennai',
        requireConfirmPassword: true,
        requireLocation: true,
      })
    ).toBe('Please enter a valid email address.');

    expect(
      validateRegisterFields({
        name: 'Pravin Kumar',
        phoneNo: '9876543210',
        email: 'pravin@example.com',
        password: 'Password@1',
        confirmPassword: 'Password@2',
        location: 'Chennai',
        requireConfirmPassword: true,
        requireLocation: true,
      })
    ).toBe('Passwords do not match. Please enter the same password.');

    expect(
      validateRegisterFields({
        name: 'Pravin Kumar',
        phoneNo: '9876543210',
        email: 'pravin@example.com',
        password: 'Password@1',
        confirmPassword: 'Password@1',
        location: '',
        requireConfirmPassword: true,
        requireLocation: true,
      })
    ).toBe('Please enter or detect your location.');
  });

  test('renders heading above photo upload and shows StyledAlertModal on duplicate email', async () => {
    mockApiGet.mockResolvedValue({
      data: {
        valid: true,
        available: false,
        exists: true,
        message: 'This email is already registered!',
      },
    });
    mockPickResumeFile.mockResolvedValue({
      file: { uri: 'file:///cv.pdf', type: 'application/pdf', name: 'cv.pdf' },
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CreateProfileScreen />);
    });

    const getText = () =>
      renderer.root
        .findAllByType(require('react-native').Text)
        .map((n) => n.props.children)
        .flat()
        .join(' ');

    const allText = getText();
    expect(allText).not.toContain('Hiring Employer');
    expect(allText).not.toContain('Allow Alerts');
    expect(allText).not.toContain('GPS');
    expect(allText.indexOf('Create your profile')).toBeLessThan(
      allText.indexOf('Upload profile photo')
    );

    const inputs = renderer.root.findAllByType(require('react-native').TextInput);
    const setField = (placeholderPart: string, value: string) => {
      const target = inputs.find((i) =>
        String(i.props.placeholder || '').includes(placeholderPart)
      );
      act(() => {
        target!.props.onChangeText(value);
      });
    };

    setField('full name', 'Pravin Kumar');
    setField('you@example.com', 'existing@example.com');
    setField('strong password', 'Pass@123');
    setField('Re-enter', 'Pass@123');
    setField('Enter city', 'Chennai');

    const uploadBtn = renderer.root.findAll(
      (n) =>
        n.props?.accessibilityLabel === 'Upload resume file' &&
        typeof n.props?.onPress === 'function'
    )[0];
    await act(async () => {
      await uploadBtn.props.onPress();
    });

    const submitBtn = renderer.root.findAll(
      (n) => typeof n.props?.onPress === 'function' && n.props?.title === 'Create Profile'
    )[0];
    await act(async () => {
      await submitBtn.props.onPress();
    });

    expect(getText()).toContain('Account Already Exists');
    expect(mockRegister).not.toHaveBeenCalled();

    const signInBtn = renderer.root
      .findAllByType(require('react-native').TouchableOpacity)
      .find((btn) =>
        btn
          .findAllByType(require('react-native').Text)
          .some((t) => t.props.children === 'Sign In')
      );
    expect(signInBtn).toBeDefined();
    act(() => {
      signInBtn!.props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Login');

    await act(async () => {
      renderer.unmount();
    });
  });

  test('creates Job Seeker profile, uploads resume, saves to DB, and moves to Permissions', async () => {
    mockApiGet.mockResolvedValue({ data: { valid: true, available: true, exists: false } });
    mockRegister.mockResolvedValue('User registered successfully!');
    mockLogin.mockResolvedValue({ token: 'jwt', role: 'SEEKER', name: 'Pravin Kumar' });
    mockPickResumeFile.mockResolvedValue({
      file: { uri: 'file:///cv.pdf', type: 'application/pdf', name: 'cv.pdf' },
    });
    mockUploadSignupResume.mockResolvedValue('/uploads/resumes/cv.pdf');
    mockApiPut.mockResolvedValue({ data: {} });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CreateProfileScreen />);
    });

    const inputs = renderer.root.findAllByType(require('react-native').TextInput);
    const setField = (placeholderPart: string, value: string) => {
      const target = inputs.find((i) =>
        String(i.props.placeholder || '').includes(placeholderPart)
      );
      act(() => {
        target!.props.onChangeText(value);
      });
    };

    setField('full name', 'Pravin Kumar');
    setField('you@example.com', 'pravin@example.com');
    setField('strong password', 'Pass@123');
    setField('Re-enter', 'Pass@123');
    setField('Enter city', 'Chennai, Tamil Nadu');

    const uploadBtn = renderer.root.findAll(
      (n) =>
        n.props?.accessibilityLabel === 'Upload resume file' &&
        typeof n.props?.onPress === 'function'
    )[0];
    await act(async () => {
      await uploadBtn.props.onPress();
    });

    const submitBtn = renderer.root.findAll(
      (n) => typeof n.props?.onPress === 'function' && n.props?.title === 'Create Profile'
    )[0];
    await act(async () => {
      await submitBtn.props.onPress();
    });

    expect(mockUploadSignupResume).toHaveBeenCalled();
    expect(mockRegister).toHaveBeenCalledWith({
      name: 'Pravin Kumar',
      email: 'pravin@example.com',
      password: 'Pass@123',
      phoneNo: '+91 9876543210',
      location: 'Chennai, Tamil Nadu',
      profilePicUrl: undefined,
      resumeUrl: '/uploads/resumes/cv.pdf',
    });
    expect(mockLogin).toHaveBeenCalledWith('pravin@example.com', 'Pass@123');
    expect(mockUpdateLocalUser).toHaveBeenCalledWith({ name: 'Pravin Kumar' });
    expect(mockReplace).toHaveBeenCalledWith('Permissions');

    await act(async () => {
      renderer.unmount();
    });
  });
});
