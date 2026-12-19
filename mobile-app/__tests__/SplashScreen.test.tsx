import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SplashScreen, SPLASH_DURATION_MS } from '../src/screens/public/SplashScreen';

const mockReplace = jest.fn();
let mockAuthLoading = false;
let mockUser: { email: string; role: string } | null = null;

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    replace: mockReplace,
  }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: mockUser, loading: mockAuthLoading }),
}));

describe('SplashScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockReplace.mockClear();
    mockAuthLoading = false;
    mockUser = null;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('renders Shivani logo, company name, and navigates guest to Onboarding after 1000 ms', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(<SplashScreen />);
    });

    const treeText = renderer.root
      .findAllByType(require('react-native').Text)
      .map((node) => node.props.children)
      .join(' ');
    expect(treeText).toContain('Shivani Technologies');

    const logos = renderer.root.findAllByProps({
      accessibilityLabel: 'Shivani Technologies logo',
    });
    expect(logos.length).toBeGreaterThan(0);

    act(() => {
      jest.advanceTimersByTime(SPLASH_DURATION_MS - 1);
    });
    expect(mockReplace).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith('Onboarding');

    act(() => {
      renderer.unmount();
    });
  });

  test('navigates signed-in user directly to MainTabs after 1000 ms', () => {
    mockUser = { email: 'seeker@example.com', role: 'SEEKER' };
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(<SplashScreen />);
    });

    act(() => {
      jest.advanceTimersByTime(SPLASH_DURATION_MS);
    });
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith('MainTabs');

    act(() => {
      renderer.unmount();
    });
  });

  test('waits until auth loading finishes if loading exceeds 1000 ms', () => {
    mockAuthLoading = true;
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(<SplashScreen />);
    });

    act(() => {
      jest.advanceTimersByTime(SPLASH_DURATION_MS);
    });
    expect(mockReplace).not.toHaveBeenCalled();

    mockAuthLoading = false;
    act(() => {
      renderer.update(<SplashScreen />);
    });
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith('Onboarding');

    act(() => {
      renderer.unmount();
    });
  });
});
