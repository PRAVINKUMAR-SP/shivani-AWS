import {
  pickProfilePhotoAsset,
  pickResumeFile,
  uploadProfilePhotoAsset,
  uploadResumeFile,
  uploadSignupProfilePhoto,
  uploadSignupResume,
} from '../src/utils/uploads';
import { setAuthHeader } from '../src/config/api';

const mockLaunchImageLibrary = jest.fn();
const mockPick = jest.fn();
const mockKeepLocalCopy = jest.fn();

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: (...args: unknown[]) => mockLaunchImageLibrary(...args),
}));

jest.mock('@react-native-documents/picker', () => ({
  pick: (...args: unknown[]) => mockPick(...args),
  keepLocalCopy: (...args: unknown[]) => mockKeepLocalCopy(...args),
  types: {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
  isErrorWithCode: (e: unknown) => Boolean((e as { code?: string })?.code),
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
}));

describe('Mobile file picker & multipart uploads', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    mockLaunchImageLibrary.mockReset();
    mockPick.mockReset();
    mockKeepLocalCopy.mockReset();
    setAuthHeader(null);
    globalThis.fetch = jest.fn();
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  test('pickProfilePhotoAsset resizes image and normalizes photo metadata', async () => {
    mockLaunchImageLibrary.mockResolvedValue({
      assets: [
        {
          uri: 'file:///cache/photo123.jpg',
          type: 'image/jpeg',
          fileName: 'My Photo',
        },
      ],
    });

    const picked = await pickProfilePhotoAsset();
    expect(mockLaunchImageLibrary).toHaveBeenCalledWith(
      expect.objectContaining({
        mediaType: 'photo',
        selectionLimit: 1,
        maxWidth: 1024,
        maxHeight: 1024,
        quality: 0.8,
      })
    );
    expect(picked.cancelled).toBeUndefined();
    expect(picked.asset).toEqual({
      uri: 'file:///cache/photo123.jpg',
      type: 'image/jpeg',
      fileName: 'My_Photo.jpg',
    });
  });

  test('pickResumeFile caches content:// URI locally and normalizes filename and MIME', async () => {
    mockPick.mockResolvedValue([
      {
        uri: 'content://com.android.providers.downloads.documents/document/42',
        name: 'Pravin Resume',
        type: 'application/pdf',
      },
    ]);
    mockKeepLocalCopy.mockResolvedValue([
      {
        status: 'success',
        localUri: 'file:///data/user/0/com.shivanitech.app/cache/Pravin_Resume.pdf',
      },
    ]);

    const picked = await pickResumeFile();
    expect(mockKeepLocalCopy).toHaveBeenCalledWith({
      files: [
        {
          uri: 'content://com.android.providers.downloads.documents/document/42',
          fileName: 'Pravin_Resume.pdf',
        },
      ],
      destination: 'cachesDirectory',
    });
    expect(picked.file).toEqual({
      uri: 'file:///data/user/0/com.shivanitech.app/cache/Pravin_Resume.pdf',
      type: 'application/pdf',
      name: 'Pravin_Resume.pdf',
    });
  });

  test('uploadProfilePhotoAsset & uploadResumeFile use fetch without overriding multipart Content-Type boundary', async () => {
    setAuthHeader('jwt-token-123');
    (globalThis.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ url: '/uploads/resumes/resume_abc.pdf' }),
    });

    const url = await uploadResumeFile({
      uri: 'file:///cache/resume.pdf',
      type: 'application/pdf',
      name: 'resume.pdf',
    });

    expect(url).toBe('/uploads/resumes/resume_abc.pdf');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const [reqUrl, reqInit] = (globalThis.fetch as jest.Mock).mock.calls[0];
    expect(reqUrl).toBe('https://shivanitech.in/api/upload/resume');
    expect(reqInit.method).toBe('POST');
    expect(reqInit.headers.Authorization).toBe('Bearer jwt-token-123');
    expect(reqInit.headers['Content-Type']).toBeUndefined();

    (globalThis.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ url: '/uploads/profiles/pic.jpg' }),
    });
    const picUrl = await uploadProfilePhotoAsset(
      { uri: 'file:///cache/pic.jpg', type: 'image/jpeg', fileName: 'pic.jpg' },
      'explicit-token'
    );
    expect(picUrl).toBe('/uploads/profiles/pic.jpg');
    expect((globalThis.fetch as jest.Mock).mock.calls[1][1].headers.Authorization).toBe(
      'Bearer explicit-token'
    );
  });

  test('signup optional upload returns null on 404 and propagates unexpected errors', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 404,
      text: async () => 'Not Found',
    });
    const res404 = await uploadSignupResume({
      uri: 'file:///cache/cv.pdf',
      type: 'application/pdf',
      name: 'cv.pdf',
    });
    expect(res404).toBeNull();

    (globalThis.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => 'Disk full',
    });
    await expect(
      uploadSignupProfilePhoto({
        uri: 'file:///cache/pic.jpg',
        type: 'image/jpeg',
        fileName: 'pic.jpg',
      })
    ).rejects.toThrow('Disk full');
  });
});
