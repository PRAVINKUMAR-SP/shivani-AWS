import { launchImageLibrary } from 'react-native-image-picker';
import {
  pick,
  keepLocalCopy,
  types,
  isErrorWithCode,
  errorCodes,
} from '@react-native-documents/picker';
import { API_BASE_URL, getAuthHeader } from '../config/api';

export interface PickedImageAsset {
  uri: string;
  type: string;
  fileName: string;
}

export interface PickedDocumentFile {
  uri: string;
  type: string;
  name: string;
}

class UploadHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function sanitizeImageMeta(
  rawType?: string,
  rawName?: string
): { type: string; fileName: string } {
  const lowerType = (rawType || '').trim().toLowerCase();
  let mime = 'image/jpeg';
  let ext = '.jpg';

  if (lowerType === 'image/png') {
    mime = 'image/png';
    ext = '.png';
  } else if (lowerType === 'image/webp') {
    mime = 'image/webp';
    ext = '.webp';
  } else if (lowerType === 'image/jpeg' || lowerType === 'image/jpg') {
    mime = 'image/jpeg';
    ext = '.jpg';
  } else if (rawName) {
    const clean = rawName.trim().toLowerCase();
    if (clean.endsWith('.png')) {
      mime = 'image/png';
      ext = '.png';
    } else if (clean.endsWith('.webp')) {
      mime = 'image/webp';
      ext = '.webp';
    }
  }

  const baseName = (rawName || `profile_${Date.now()}`)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.[^.]+$/, '');

  return {
    type: mime,
    fileName: `${baseName || `profile_${Date.now()}`}${ext}`,
  };
}

function sanitizeDocumentMeta(
  rawType?: string | null,
  rawName?: string | null
): { type: string; name: string } {
  const lowerType = (rawType || '').trim().toLowerCase();
  const lowerName = (rawName || '').trim().toLowerCase();

  let mime = 'application/pdf';
  let ext = '.pdf';

  if (
    lowerType === 'application/msword' ||
    lowerName.endsWith('.doc')
  ) {
    mime = 'application/msword';
    ext = '.doc';
  } else if (
    lowerType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lowerName.endsWith('.docx')
  ) {
    mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    ext = '.docx';
  }

  const cleanedBase = (rawName || `resume_${Date.now()}`)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.(pdf|docx?|PDF|DOCX?)$/, '');

  return {
    type: mime,
    name: `${cleanedBase || `resume_${Date.now()}`}${ext}`,
  };
}

function buildUploadFormData(uri: string, type: string, name: string): FormData {
  const formData = new FormData();
  formData.append('file', {
    uri,
    type,
    name,
  } as unknown as Blob);
  return formData;
}

async function postUpload(
  endpoint: string,
  uri: string,
  type: string,
  name: string,
  tokenOverride?: string
): Promise<string> {
  const formData = buildUploadFormData(uri, type, name);
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  const authHeader = tokenOverride
    ? tokenOverride.startsWith('Bearer ')
      ? tokenOverride
      : `Bearer ${tokenOverride}`
    : getAuthHeader();
  if (authHeader) {
    headers.Authorization = authHeader;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  let response: Response;
  try {
    // Use native fetch without manual Content-Type so RN NetworkingModule auto-attaches multipart boundary
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData as unknown as BodyInit_,
      signal: controller.signal,
    });
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      throw new Error('Upload timed out. Please check your internet connection and retry.');
    }
    throw new Error('Network error while uploading file. Please check your connection.');
  } finally {
    clearTimeout(timeoutId);
  }

  const rawText = await response.text().catch(() => '');
  let parsed: { url?: string; message?: string; error?: string } | null = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const serverMsg =
      parsed?.message ||
      parsed?.error ||
      (rawText && !rawText.trim().startsWith('<') ? rawText.trim() : '');
    const fallback =
      response.status === 401 || response.status === 403
        ? 'Session expired or unauthorized. Please sign in again.'
        : response.status === 413
          ? 'File is too large to upload (max 15MB).'
          : `Upload failed (HTTP ${response.status}).`;
    throw new UploadHttpError(response.status, serverMsg || fallback);
  }

  if (!parsed?.url) {
    throw new Error('Server did not return uploaded file URL.');
  }

  return parsed.url;
}

async function postOptionalSignupUpload(
  endpoint: string,
  uri: string,
  type: string,
  name: string
): Promise<string | null> {
  try {
    return await postUpload(endpoint, uri, type, name);
  } catch (err) {
    if (err instanceof UploadHttpError && (err.status === 404 || err.status === 405)) {
      return null;
    }
    throw err;
  }
}

export async function pickProfilePhotoAsset(): Promise<{
  asset?: PickedImageAsset;
  cancelled?: boolean;
}> {
  const result = await launchImageLibrary({
    mediaType: 'photo',
    selectionLimit: 1,
    maxWidth: 1024,
    maxHeight: 1024,
    quality: 0.8,
  });

  if (result.didCancel) {
    return { cancelled: true };
  }

  if (result.errorCode) {
    throw new Error(result.errorMessage || `Could not access photos (${result.errorCode}).`);
  }

  const asset = result.assets?.[0];
  if (!asset?.uri) {
    throw new Error(result.errorMessage || 'No image selected.');
  }

  const meta = sanitizeImageMeta(asset.type, asset.fileName);
  return {
    asset: {
      uri: asset.uri,
      type: meta.type,
      fileName: meta.fileName,
    },
  };
}

export async function uploadSignupProfilePhoto(asset: PickedImageAsset): Promise<string | null> {
  return postOptionalSignupUpload(
    '/api/auth/upload-profile-pic',
    asset.uri,
    asset.type,
    asset.fileName
  );
}

export async function uploadProfilePhotoAsset(
  asset: PickedImageAsset,
  tokenOverride?: string
): Promise<string> {
  return postUpload(
    '/api/upload/profile-pic',
    asset.uri,
    asset.type,
    asset.fileName,
    tokenOverride
  );
}

export async function pickAndUploadProfilePhoto(): Promise<{ url?: string; cancelled?: boolean }> {
  const picked = await pickProfilePhotoAsset();
  if (picked.cancelled || !picked.asset) {
    return { cancelled: true };
  }
  const url = await uploadProfilePhotoAsset(picked.asset);
  return { url };
}

export async function pickResumeFile(): Promise<{
  file?: PickedDocumentFile;
  cancelled?: boolean;
}> {
  try {
    const [file] = await pick({
      type: [types.pdf, types.doc, types.docx],
    });
    if (!file?.uri) {
      return { cancelled: true };
    }

    const pdfOption = file.isVirtual
      ? file.convertibleToMimeTypes?.find(item => item.mimeType === 'application/pdf')
      : undefined;
    const convertType = file.isVirtual
      ? pdfOption?.mimeType ?? file.convertibleToMimeTypes?.[0]?.mimeType
      : undefined;
    const meta = sanitizeDocumentMeta(convertType || file.type, file.name);
    let resolvedUri = file.uri;

    try {
      const copies = await keepLocalCopy({
        files: [
          {
            uri: file.uri,
            fileName: meta.name,
            ...(convertType ? { convertVirtualFileToType: convertType } : {}),
          },
        ],
        destination: 'cachesDirectory',
      });
      const first = copies?.[0];
      if (first?.status === 'success' && first.localUri) {
        resolvedUri = first.localUri;
      }
    } catch {
      // Fall back to original URI if local cache copy is unavailable
    }

    return {
      file: {
        uri: resolvedUri,
        type: meta.type,
        name: meta.name,
      },
    };
  } catch (err) {
    if (isErrorWithCode(err) && err.code === errorCodes.OPERATION_CANCELED) {
      return { cancelled: true };
    }
    throw err;
  }
}

export async function uploadSignupResume(file: PickedDocumentFile): Promise<string | null> {
  return postOptionalSignupUpload('/api/auth/upload-resume', file.uri, file.type, file.name);
}

export async function uploadResumeFile(
  file: PickedDocumentFile,
  tokenOverride?: string
): Promise<string> {
  return postUpload('/api/upload/resume', file.uri, file.type, file.name, tokenOverride);
}

export async function pickAndUploadResume(): Promise<{ url?: string; cancelled?: boolean }> {
  const picked = await pickResumeFile();
  if (picked.cancelled || !picked.file) {
    return { cancelled: true };
  }
  const url = await uploadResumeFile(picked.file);
  return { url };
}
