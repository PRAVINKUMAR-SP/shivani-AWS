import {
  formatSalaryDisplay,
  formatPostedDate,
  getInitials,
  resolveAssetUrl,
  extractErrorMessage,
  calculateProfileCompletion,
} from '../src/utils/helpers';
import { ASSESSMENT_CATEGORIES } from '../src/data/assessments';
import { LIGHT_COLORS, DARK_COLORS, getStatusStyle } from '../src/theme/colors';

describe('Shivani Tech Mobile Core Utilities & Data', () => {
  test('formats initials cleanly', () => {
    expect(getInitials('Pravin Kumar')).toBe('PK');
    expect(getInitials('Shivani')).toBe('SH');
    expect(getInitials('')).toBe('U');
  });

  test('resolves upload asset URLs against production shivanitech.in', () => {
    expect(resolveAssetUrl('/uploads/resumes/cv.pdf')).toBe(
      'https://shivanitech.in/api/uploads/resumes/cv.pdf'
    );
    expect(resolveAssetUrl('http://localhost:8081/uploads/profiles/a.png')).toBe(
      'https://shivanitech.in/api/uploads/profiles/a.png'
    );
    expect(resolveAssetUrl('https://cdn.example.com/pic.png')).toBe(
      'https://cdn.example.com/pic.png'
    );
  });

  test('formats salary and posted date consistently with website', () => {
    expect(formatSalaryDisplay('5 LPA')).toBe('₹5 LPA');
    expect(formatSalaryDisplay('25000 monthly')).toBe('₹25,000 / mo');
    expect(formatSalaryDisplay('')).toBe('Not disclosed');
    expect(formatPostedDate(new Date().toISOString())).toBe('Today');
  });

  test('extracts API error messages cleanly', () => {
    expect(extractErrorMessage({ response: { data: 'Email is already in use!' } }, 'Fallback')).toBe(
      'Email is already in use!'
    );
    expect(
      extractErrorMessage({ response: { data: { message: 'Unauthorized access' } } }, 'Fallback')
    ).toBe('Unauthorized access');
  });

  test('includes all 6 assessment categories with 20 questions each', () => {
    expect(ASSESSMENT_CATEGORIES).toHaveLength(6);
    for (const cat of ASSESSMENT_CATEGORIES) {
      expect(cat.qBank).toHaveLength(20);
      for (const q of cat.qBank) {
        expect(q.options.length).toBeGreaterThanOrEqual(4);
        expect(q.ans).toBeGreaterThanOrEqual(0);
        expect(q.ans).toBeLessThan(q.options.length);
      }
    }
  });

  test('maps status badges accurately in light and dark themes', () => {
    expect(getStatusStyle('SHORTLISTED', LIGHT_COLORS).text).toBe(LIGHT_COLORS.success);
    expect(getStatusStyle('REJECTED', DARK_COLORS).text).toBe(DARK_COLORS.danger);
    expect(getStatusStyle('PENDING', LIGHT_COLORS).text).toBe(LIGHT_COLORS.warning);
  });

  test('computes profile completion and lists missing sections accurately', () => {
    const partial = calculateProfileCompletion(
      {
        name: 'Pravin Kumar',
        phoneNo: '+91 9876543210',
        location: 'Chennai',
        resumeUrl: '/uploads/resumes/cv.pdf',
      },
      'pravin@example.com'
    );
    expect(partial.percentage).toBeLessThan(100);
    expect(partial.missingSections).toContain('Top Skills');
    expect(partial.missingSections).toContain('Education');

    const full = calculateProfileCompletion(
      {
        name: 'Pravin Kumar',
        phoneNo: '+91 9876543210',
        location: 'Chennai',
        resumeUrl: '/uploads/resumes/cv.pdf',
        skills: 'React, TypeScript, Java',
        jobRole: 'Software Engineer',
        collegeName: 'Anna University',
        course: 'B.E.',
        department: 'CSE',
        cgpa: '8.7',
        aboutMe: 'Full-stack developer focused on mobile and Java services.',
      },
      'pravin@example.com'
    );
    expect(full.percentage).toBe(100);
    expect(full.missingSections).toHaveLength(0);
  });
});
