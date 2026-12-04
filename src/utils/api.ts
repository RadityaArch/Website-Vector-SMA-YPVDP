import type {
  AboutConfig,
  DocumentationItem,
  LandingConfig,
  ProjectItem,
  SiteContent,
  StudioConfig,
} from '../types.ts';
import { DEFAULT_SITE_CONTENT, normalizeSiteContent } from './content.ts';
import {
  deleteDocumentationFromFirestore,
  deleteProjectFromFirestore,
  fetchSiteContentFromFirestore,
  importSiteContentToFirestore,
  isAuthorizedAdminUser,
  saveAboutToFirestore,
  saveLandingToFirestore,
  saveStudioToFirestore,
  uploadImageToFirestore,
  upsertDocumentationToFirestore,
  upsertProjectToFirestore,
} from './firestoreContent.ts';

const TOKEN_STORAGE_KEY = 'vector_editor_token';
let memoryToken: string | null = null;
let cachedLatestContent: SiteContent = normalizeSiteContent(DEFAULT_SITE_CONTENT);

export function syncCachedSiteContent(next: SiteContent): void {
  cachedLatestContent = normalizeSiteContent(next);
}

function getStoredToken(): string | null {
  if (memoryToken) return memoryToken;
  try {
    const localToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (localToken) {
      memoryToken = localToken;
      return localToken;
    }
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  try {
    const sessionToken = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (sessionToken) {
      memoryToken = sessionToken;
      return sessionToken;
    }
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  return null;
}

function setStoredToken(token: string | null): void {
  memoryToken = token;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted iframes
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string> | undefined) || {}),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    credentials: 'include',
    cache: 'no-store',
    ...options,
    headers,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && url !== '/api/auth/login') {
      setStoredToken(null);
    }
    if (typeof data?.error === 'string' && data.error.trim()) {
      throw new Error(data.error);
    }
    if (response.status === 404 && url.startsWith('/api/')) {
      throw new Error(
        'Endpoint API (/api) tidak ditemukan (404). Pastikan fungsi serverless Vercel atau server Express aktif.'
      );
    }
    throw new Error(`Request failed (${response.status})`);
  }
  return data as T;
}

export interface ServerHealthInfo {
  ok: boolean;
  runtime?: string;
  readOnlyStorage?: boolean;
}

export async function fetchServerHealth(): Promise<ServerHealthInfo> {
  return requestJson<ServerHealthInfo>('/api/health');
}

export async function fetchSiteContentFromApi(): Promise<SiteContent> {
  const raw = await requestJson<Partial<SiteContent>>('/api/content');
  const normalized = normalizeSiteContent(raw);
  cachedLatestContent = normalized;
  return normalized;
}

export async function fetchSiteContent(): Promise<SiteContent> {
  try {
    const { content, isSeeded } = await fetchSiteContentFromFirestore();
    if (!isSeeded) {
      try {
        return await fetchSiteContentFromApi();
      } catch {
        cachedLatestContent = content;
        return content;
      }
    }
    cachedLatestContent = content;
    return content;
  } catch (firestoreError) {
    try {
      return await fetchSiteContentFromApi();
    } catch {
      throw firestoreError;
    }
  }
}

export async function fetchAuthSession(): Promise<{ authenticated: boolean }> {
  return requestJson<{ authenticated: boolean }>('/api/auth/session');
}

export async function loginEditorPin(
  pin: string
): Promise<{ authenticated: boolean; token?: string }> {
  const res = await requestJson<{ authenticated: boolean; token?: string }>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }
  );
  if (res.authenticated && res.token) {
    setStoredToken(res.token);
  }
  return res;
}

export async function logoutEditor(): Promise<{ authenticated: boolean }> {
  setStoredToken(null);
  return requestJson<{ authenticated: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

async function canFallbackToLocalExpress(): Promise<boolean> {
  try {
    const health = await fetchServerHealth();
    return Boolean(health.ok && !health.readOnlyStorage);
  } catch {
    return false;
  }
}

export async function saveLandingConfig(
  landing: LandingConfig
): Promise<{ content: SiteContent; persistedTo: 'firestore' | 'local' }> {
  if (isAuthorizedAdminUser()) {
    const content = await saveLandingToFirestore(landing, cachedLatestContent);
    cachedLatestContent = content;
    return { content, persistedTo: 'firestore' };
  }
  if (await canFallbackToLocalExpress()) {
    const res = await requestJson<{ content: SiteContent }>('/api/content/landing', {
      method: 'PUT',
      body: JSON.stringify(landing),
    });
    const normalized = normalizeSiteContent(res.content);
    cachedLatestContent = normalized;
    return { content: normalized, persistedTo: 'local' };
  }
  const content = await saveLandingToFirestore(landing, cachedLatestContent);
  cachedLatestContent = content;
  return { content, persistedTo: 'firestore' };
}

export async function saveAboutConfig(
  about: AboutConfig
): Promise<{ content: SiteContent; persistedTo: 'firestore' | 'local' }> {
  if (isAuthorizedAdminUser()) {
    const content = await saveAboutToFirestore(about, cachedLatestContent);
    cachedLatestContent = content;
    return { content, persistedTo: 'firestore' };
  }
  if (await canFallbackToLocalExpress()) {
    const res = await requestJson<{ content: SiteContent }>('/api/content/about', {
      method: 'PUT',
      body: JSON.stringify(about),
    });
    const normalized = normalizeSiteContent(res.content);
    cachedLatestContent = normalized;
    return { content: normalized, persistedTo: 'local' };
  }
  const content = await saveAboutToFirestore(about, cachedLatestContent);
  cachedLatestContent = content;
  return { content, persistedTo: 'firestore' };
}

export async function saveStudioConfig(
  studio: StudioConfig
): Promise<{ content: SiteContent; persistedTo: 'firestore' | 'local' }> {
  if (isAuthorizedAdminUser()) {
    const content = await saveStudioToFirestore(studio, cachedLatestContent);
    cachedLatestContent = content;
    return { content, persistedTo: 'firestore' };
  }
  if (await canFallbackToLocalExpress()) {
    const res = await requestJson<{ content: SiteContent }>('/api/content/studio', {
      method: 'PUT',
      body: JSON.stringify(studio),
    });
    const normalized = normalizeSiteContent(res.content);
    cachedLatestContent = normalized;
    return { content: normalized, persistedTo: 'local' };
  }
  const content = await saveStudioToFirestore(studio, cachedLatestContent);
  cachedLatestContent = content;
  return { content, persistedTo: 'firestore' };
}

export async function createProject(
  project: Omit<ProjectItem, 'id' | 'slug'> & { id?: string; slug?: string }
): Promise<{ content: SiteContent; project: ProjectItem }> {
  if (isAuthorizedAdminUser()) {
    const res = await upsertProjectToFirestore(project, cachedLatestContent);
    cachedLatestContent = res.content;
    return res;
  }
  if (await canFallbackToLocalExpress()) {
    const res = await requestJson<{ content: SiteContent; project: ProjectItem }>(
      '/api/projects',
      {
        method: 'POST',
        body: JSON.stringify(project),
      }
    );
    cachedLatestContent = normalizeSiteContent(res.content);
    return { content: cachedLatestContent, project: res.project };
  }
  const res = await upsertProjectToFirestore(project, cachedLatestContent);
  cachedLatestContent = res.content;
  return res;
}

export async function updateProject(
  project: ProjectItem
): Promise<{ content: SiteContent; project: ProjectItem }> {
  if (isAuthorizedAdminUser()) {
    const res = await upsertProjectToFirestore(project, cachedLatestContent);
    cachedLatestContent = res.content;
    return res;
  }
  if (await canFallbackToLocalExpress()) {
    const res = await requestJson<{ content: SiteContent; project: ProjectItem }>(
      `/api/projects/${encodeURIComponent(project.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(project),
      }
    );
    cachedLatestContent = normalizeSiteContent(res.content);
    return { content: cachedLatestContent, project: res.project };
  }
  const res = await upsertProjectToFirestore(project, cachedLatestContent);
  cachedLatestContent = res.content;
  return res;
}

export async function deleteProject(
  id: string
): Promise<{ content: SiteContent }> {
  if (isAuthorizedAdminUser()) {
    const content = await deleteProjectFromFirestore(id, cachedLatestContent);
    cachedLatestContent = content;
    return { content };
  }
  if (await canFallbackToLocalExpress()) {
    const res = await requestJson<{ content: SiteContent }>(
      `/api/projects/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    cachedLatestContent = normalizeSiteContent(res.content);
    return { content: cachedLatestContent };
  }
  const content = await deleteProjectFromFirestore(id, cachedLatestContent);
  cachedLatestContent = content;
  return { content };
}

export async function createDocumentation(
  item: Omit<DocumentationItem, 'id'> & { id?: string }
): Promise<{ content: SiteContent; item: DocumentationItem }> {
  if (isAuthorizedAdminUser()) {
    const res = await upsertDocumentationToFirestore(item, cachedLatestContent);
    cachedLatestContent = res.content;
    return res;
  }
  if (await canFallbackToLocalExpress()) {
    const res = await requestJson<{ content: SiteContent; item: DocumentationItem }>(
      '/api/documentation',
      {
        method: 'POST',
        body: JSON.stringify(item),
      }
    );
    cachedLatestContent = normalizeSiteContent(res.content);
    return { content: cachedLatestContent, item: res.item };
  }
  const res = await upsertDocumentationToFirestore(item, cachedLatestContent);
  cachedLatestContent = res.content;
  return res;
}

export async function updateDocumentation(
  item: DocumentationItem
): Promise<{ content: SiteContent; item: DocumentationItem }> {
  if (isAuthorizedAdminUser()) {
    const res = await upsertDocumentationToFirestore(item, cachedLatestContent);
    cachedLatestContent = res.content;
    return res;
  }
  if (await canFallbackToLocalExpress()) {
    const res = await requestJson<{ content: SiteContent; item: DocumentationItem }>(
      `/api/documentation/${encodeURIComponent(item.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(item),
      }
    );
    cachedLatestContent = normalizeSiteContent(res.content);
    return { content: cachedLatestContent, item: res.item };
  }
  const res = await upsertDocumentationToFirestore(item, cachedLatestContent);
  cachedLatestContent = res.content;
  return res;
}

export async function deleteDocumentation(
  id: string
): Promise<{ content: SiteContent }> {
  if (isAuthorizedAdminUser()) {
    const content = await deleteDocumentationFromFirestore(
      id,
      cachedLatestContent
    );
    cachedLatestContent = content;
    return { content };
  }
  if (await canFallbackToLocalExpress()) {
    const res = await requestJson<{ content: SiteContent }>(
      `/api/documentation/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    cachedLatestContent = normalizeSiteContent(res.content);
    return { content: cachedLatestContent };
  }
  const content = await deleteDocumentationFromFirestore(
    id,
    cachedLatestContent
  );
  cachedLatestContent = content;
  return { content };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file: File): Promise<string> {
  if (isAuthorizedAdminUser()) {
    return uploadImageToFirestore(file);
  }
  if (await canFallbackToLocalExpress()) {
    const dataUrl = await readFileAsDataUrl(file);
    const res = await requestJson<{ url: string }>('/api/upload', {
      method: 'POST',
      body: JSON.stringify({ dataUrl, fileName: file.name }),
    });
    return res.url;
  }
  return uploadImageToFirestore(file);
}

export async function importBackupSiteContent(
  next: SiteContent
): Promise<SiteContent> {
  const saved = await importSiteContentToFirestore(next);
  cachedLatestContent = saved;
  return saved;
}
