import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SeekerHomeScreen } from '../src/screens/seeker/SeekerHomeScreen';

const mockNavigate = jest.fn();
const mockApiGet = jest.fn();

jest.mock('@react-navigation/native', () => {
  const ReactMock = require('react');
  return {
    NavigationContext: ReactMock.createContext({ navigate: (...args: unknown[]) => mockNavigate(...args) }),
    useNavigation: () => ({ navigate: (...args: unknown[]) => mockNavigate(...args) }),
    useFocusEffect: (cb: () => void) => {
      ReactMock.useEffect(() => {
        cb();
      }, [cb]);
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
    user: { email: 'pravin@example.com', role: 'SEEKER', name: 'Pravin Kumar' },
    logout: jest.fn(),
  }),
}));

jest.mock('../src/context/ToastContext', () => ({
  useToast: () => ({
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
    showToast: jest.fn(),
  }),
}));

jest.mock('../src/config/api', () => ({
  apiClient: {
    get: (...args: unknown[]) => mockApiGet(...args),
    post: jest.fn(),
  },
}));

jest.mock('lucide-react-native', () => {
  const ReactMock = require('react');
  const icon = (name: string) => () => ReactMock.createElement(name);
  return {
    Search: icon('Search'),
    MapPin: icon('MapPin'),
    Briefcase: icon('Briefcase'),
    Check: icon('Check'),
    Award: icon('Award'),
    ArrowRight: icon('ArrowRight'),
    SlidersHorizontal: icon('SlidersHorizontal'),
    X: icon('X'),
    Clock: icon('Clock'),
    Bookmark: icon('Bookmark'),
    ChevronDown: icon('ChevronDown'),
    Bell: icon('Bell'),
    ArrowLeft: icon('ArrowLeft'),
    Menu: icon('Menu'),
    Home: icon('Home'),
    Building2: icon('Building2'),
    Wrench: icon('Wrench'),
    IndianRupee: icon('IndianRupee'),
    PhoneCall: icon('PhoneCall'),
    FileText: icon('FileText'),
    User: icon('User'),
    Globe: icon('Globe'),
    LogOut: icon('LogOut'),
    LogIn: icon('LogIn'),
    ChevronRight: icon('ChevronRight'),
  };
});

const SAMPLE_JOBS = [
  {
    id: 1,
    title: 'React Native Engineer',
    company: 'Shivani Tech',
    location: 'Chennai',
    type: 'Full-time',
    tags: ['React Native', 'TypeScript'],
  },
  {
    id: 2,
    title: 'Java Backend Developer',
    company: 'CloudCorp',
    location: 'Bengaluru',
    type: 'Full-time',
    tags: ['Java', 'Spring Boot'],
  },
];

function setupApiMock({
  profile,
  testCompleted,
}: {
  profile: Record<string, string>;
  testCompleted: boolean;
}) {
  mockApiGet.mockImplementation((url: string) => {
    switch (url) {
      case '/api/jobs':
        return Promise.resolve({ data: SAMPLE_JOBS });
      case '/api/applications/seeker':
        return Promise.resolve({ data: [] });
      case '/api/seeker/saved-jobs':
        return Promise.resolve({ data: [] });
      case '/api/seeker/notifications':
        return Promise.resolve({ data: [{ id: 1, message: 'Hi', read: false }] });
      case '/api/seeker/stats':
        return Promise.resolve({
          data: { appliedCount: 2, shortlistedCount: 1, matchingCount: 5 },
        });
      case '/api/users/profile':
        return Promise.resolve({ data: profile });
      case '/api/test/status':
        return Promise.resolve({ data: { completed: testCompleted } });
      default:
        return Promise.resolve({ data: {} });
    }
  });
}

function getAllText(renderer: ReactTestRenderer.ReactTestRenderer): string {
  return renderer.root
    .findAllByType(require('react-native').Text)
    .map((n) => (Array.isArray(n.props.children) ? n.props.children.join('') : String(n.props.children ?? '')))
    .join(' ');
}

describe('SeekerHomeScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockNavigate.mockClear();
    mockApiGet.mockReset();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  test('shows profile completion banner and Skill Test button when incomplete and 0 tests attended, plus filters by skill tags', async () => {
    setupApiMock({
      profile: {
        name: 'Pravin Kumar',
        phoneNo: '+91 9876543210',
        location: 'Chennai',
        resumeUrl: '/uploads/resumes/cv.pdf',
      },
      testCompleted: false,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<SeekerHomeScreen />);
    });

    const text = getAllText(renderer);
    expect(text).toContain('PROFILE 42% READY');
    expect(text).toContain('Top Skills');
    expect(text).toContain('Education');
    expect(text).toContain('Skill Test');
    expect(text).toContain('Applied');
    expect(text).toContain('Shortlist');
    expect(text).toContain('Matches');

    // Both jobs visible before filtering
    expect(text).toContain('React Native Engineer');
    expect(text).toContain('Java Backend Developer');

    // Filter by skill tag "Spring Boot" via search bar
    const inputs = renderer.root.findAllByType(require('react-native').TextInput);
    const searchInput = inputs.find((i) => i.props.placeholder === 'Job title, company, skills...')!;
    await act(async () => {
      searchInput.props.onChangeText('Spring Boot');
    });

    const filteredText = getAllText(renderer);
    expect(filteredText).toContain('Java Backend Developer');
    expect(filteredText).not.toContain('React Native Engineer');

    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    act(() => {
      renderer.unmount();
    });
  });

  test('hides profile banner at 100% completion and hides Skill Test when 1 test is attended', async () => {
    setupApiMock({
      profile: {
        name: 'Pravin Kumar',
        phoneNo: '+91 9876543210',
        location: 'Chennai',
        resumeUrl: '/uploads/resumes/cv.pdf',
        skills: 'React Native, Java',
        jobRole: 'Full Stack Developer',
        collegeName: 'Anna University',
        course: 'B.E.',
        department: 'CSE',
        cgpa: '8.7',
        aboutMe: 'Passionate engineer',
      },
      testCompleted: true,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<SeekerHomeScreen />);
    });

    const text = getAllText(renderer);
    expect(text).not.toContain('READY');
    expect(text).not.toContain('Skill Test');
    expect(text).not.toContain('Tested');

    const skillBadges = renderer.root.findAll(
      (n) => n.props?.accessibilityLabel === 'Take Skill Test'
    );
    expect(skillBadges).toHaveLength(0);

    const completeBanners = renderer.root.findAll(
      (n) => n.props?.accessibilityLabel === 'Complete your profile'
    );
    expect(completeBanners).toHaveLength(0);

    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    act(() => {
      renderer.unmount();
    });
  });
});
