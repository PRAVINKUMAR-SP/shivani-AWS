import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { OnboardingScreen, ONBOARDING_SLIDES } from '../src/screens/public/OnboardingScreen';

const mockReplace = jest.fn();
const mockReset = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    replace: mockReplace,
    reset: mockReset,
  }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('lucide-react-native', () => {
  const ReactMock = require('react');
  return {
    ArrowRight: () => ReactMock.createElement('ArrowRight'),
  };
});

describe('OnboardingScreen', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockReset.mockClear();
  });

  test('renders 3 entry slides and moves from Next -> Next -> Get Started -> Register', () => {
    expect(ONBOARDING_SLIDES).toHaveLength(3);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<OnboardingScreen />);
    });

    const getAllText = () =>
      renderer.root
        .findAllByType(require('react-native').Text)
        .map((n) => n.props.children)
        .flat()
        .join(' ');

    const text = getAllText();
    expect(text).toContain('Find Your Dream Job');
    expect(text).toContain('Top Hiring Companies');
    expect(text).toContain('Shivani Technologies');
    expect(text).toContain('Next');

    const findCta = (label: string) =>
      renderer.root.findAll(
        (node) =>
          node.props?.accessibilityLabel === label && typeof node.props?.onPress === 'function'
      )[0];

    // Slide 0 -> Slide 1
    act(() => {
      findCta('Next').props.onPress();
    });
    expect(getAllText()).toContain('Next');
    expect(mockReplace).not.toHaveBeenCalled();

    // Slide 1 -> Slide 2
    act(() => {
      findCta('Next').props.onPress();
    });
    expect(getAllText()).toContain('Get Started');
    expect(mockReplace).not.toHaveBeenCalled();

    // Slide 2 -> Register
    act(() => {
      findCta('Get Started').props.onPress();
    });
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith('Register');

    act(() => {
      renderer.unmount();
    });
  });

  test('Skip resets navigation directly to MainTabs', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<OnboardingScreen />);
    });

    const skipBtn = renderer.root.findByProps({ accessibilityLabel: 'Skip onboarding' });
    act(() => {
      skipBtn.props.onPress();
    });

    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });

    act(() => {
      renderer.unmount();
    });
  });
});
