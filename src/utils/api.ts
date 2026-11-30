import type {
  AboutConfig,
  DocumentationItem,
  LandingConfig,
  ProjectItem,
  SiteContent,
} from '../types.ts';
import { DEFAULT_SITE_CONTENT, normalizeSiteContent } from './content.ts';
import {
  deleteDocumentationFromFirestore,
  deleteProjectFromFirestore,
  fetchSiteContentFromFirestore,
  importSiteContentToFirestore,
  saveAboutToFirestore,
  saveLandingToFirestore,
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
    const { content } = await fetchSiteContentFromFirestore();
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

export async function saveLandingConfig(
  landing: LandingConfig
): Promise<{ content: SiteContent }> {
  const content = await saveLandingToFirestore(landing, cachedLatestContent);
  cachedLatestContent = content;
  return { content };
}

export async function saveAboutConfig(
  about: AboutConfig
): Promise<{ content: SiteContent }> {
  const content = await saveAboutToFirestore(about, cachedLatestContent);
  cachedLatestContent = content;
  return { content };
}

export async function createProject(
  project: Omit<ProjectItem, 'id' | 'slug'> & { id?: string; slug?: string }
): Promise<{ content: SiteContent; project: ProjectItem }> {
  const res = await upsertProjectToFirestore(project, cachedLatestContent);
  cachedLatestContent = res.content;
  return res;
}

export async function updateProject(
  project: ProjectItem
): Promise<{ content: SiteContent; project: ProjectItem }> {
  const res = await upsertProjectToFirestore(project, cachedLatestContent);
  cachedLatestContent = res.content;
  return res;
}

export async function deleteProject(
  id: string
): Promise<{ content: SiteContent }> {
  const content = await deleteProjectFromFirestore(id, cachedLatestContent);
  cachedLatestContent = content;
  return { content };
}

export async function createDocumentation(
  item: Omit<DocumentationItem, 'id'> & { id?: string }
): Promise<{ content: SiteContent; item: DocumentationItem }> {
  const res = await upsertDocumentationToFirestore(item, cachedLatestContent);
  cachedLatestContent = res.content;
  return res;
}

export async function updateDocumentation(
  item: DocumentationItem
): Promise<{ content: SiteContent; item: DocumentationItem }> {
  const res = await upsertDocumentationToFirestore(item, cachedLatestContent);
  cachedLatestContent = res.content;
  return res;
}

export async function deleteDocumentation(
  id: string
): Promise<{ content: SiteContent }> {
  const content = await deleteDocumentationFromFirestore(
    id,
    cachedLatestContent
  );
  cachedLatestContent = content;
  return { content };
}

export async function uploadImageFile(file: File): Promise<string> {
  return uploadImageToFirestore(file);
}

export async function importBackupSiteContent(
  next: SiteContent
): Promise<SiteContent> {
  const saved = await importSiteContentToFirestore(next);
  cachedLatestContent = saved;
  return saved;
}
