import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { AppHeader } from '../src/components/AppHeader';

const mockNavigate = jest.fn();
const mockLogout = jest.fn();
let mockUser: { email: string; role: string; name?: string } | null = {
  email: 'pravin@example.com',
  role: 'SEEKER',
  name: 'Pravin Kumar',
};

jest.mock('@react-navigation/native', () => {
  const ReactMock = require('react');
  return {
    NavigationContext: ReactMock.createContext({ navigate: (...args: unknown[]) => mockNavigate(...args) }),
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
    user: mockUser,
    logout: mockLogout,
  }),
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
  };
});

describe('AppHeader (Centered Logo + Left Menubar Drawer)', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockLogout.mockClear();
    mockUser = { email: 'pravin@example.com', role: 'SEEKER', name: 'Pravin Kumar' };
  });

  test('renders left menubar button, centered SHIVANI TECH logo/brand, and opens drawer menu', () => {
    const onNotifications = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <AppHeader unreadCount={3} onPressNotifications={onNotifications} />
      );
    });

    const texts = renderer.root
      .findAllByType(require('react-native').Text)
      .map((n) => (Array.isArray(n.props.children) ? n.props.children.join('') : String(n.props.children)));
    expect(texts).toContain('SHIVANI TECH');

    const menuBtn = renderer.root.findAll(
      (n) => n.props?.accessibilityLabel === 'Open menu' && typeof n.props?.onPress === 'function'
    )[0];
    expect(menuBtn).toBeDefined();

    const modalBefore = renderer.root.findByType(require('react-native').Modal);
    expect(modalBefore.props.visible).toBe(false);

    act(() => {
      menuBtn.props.onPress();
    });

    const modalAfter = renderer.root.findByType(require('react-native').Modal);
    expect(modalAfter.props.visible).toBe(true);

    const companiesBtn = renderer.root.findAll(
      (n) =>
        typeof n.props?.onPress === 'function' &&
        n.findAllByType(require('react-native').Text).some((t) => t.props.children === 'Hiring Companies')
    )[0];
    act(() => {
      companiesBtn.props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Companies', undefined);

    act(() => {
      renderer.unmount();
    });
  });

  test('renders Go back button when showBack and onBack are supplied', () => {
    mockUser = null;
    const onBack = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <AppHeader title="Job Details" showBack onBack={onBack} />
      );
    });

    const backBtn = renderer.root.findAll(
      (n) => n.props?.accessibilityLabel === 'Go back' && typeof n.props?.onPress === 'function'
    )[0];
    expect(backBtn).toBeDefined();

    const menuBtns = renderer.root.findAll(
      (n) => n.props?.accessibilityLabel === 'Open menu'
    );
    expect(menuBtns).toHaveLength(0);

    act(() => {
      backBtn.props.onPress();
    });
    expect(onBack).toHaveBeenCalledTimes(1);

    act(() => {
      renderer.unmount();
    });
  });
});
