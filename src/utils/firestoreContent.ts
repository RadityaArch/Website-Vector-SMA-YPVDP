import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  AboutConfig,
  DocumentationItem,
  LandingConfig,
  ProjectItem,
  SiteContent,
  StudioConfig,
} from '../types.ts';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { DEFAULT_SITE_CONTENT, normalizeSiteContent } from './content.ts';
import { computeScaledDimensions, IMAGE_COMPRESSION_STEPS } from './media.ts';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_MEDIA_DATA_URL_LENGTH,
  sanitizeAboutPayload,
  sanitizeDocumentationPayload,
  sanitizeLandingPayload,
  sanitizeProjectPayload,
  sanitizeStudioPayload,
  slugifyFirestoreId,
} from './firestoreValidation.ts';

export const ADMIN_EMAILS = [
  'niertopian@gmail.com',
  'vectorypvdp@gmail.com',
] as const;
export const ADMIN_EMAIL = ADMIN_EMAILS[0];
const MEDIA_PREFIX = 'media://';
const mediaDataCache = new Map<string, string>();

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (ADMIN_EMAILS as readonly string[]).includes(normalized);
}

export function isAuthorizedAdminUser(): boolean {
  const user = auth.currentUser;
  if (!user) return false;
  return Boolean(user.emailVerified && isAdminEmail(user.email));
}

function requireAdminUid(): string {
  const user = auth.currentUser;
  if (!user) {
    throw new Error(
      `Hubungkan Akun Google Admin (${ADMIN_EMAILS.join(' atau ')}) di bilah atas Editor agar perubahan tersimpan permanen ke Firebase Firestore.`
    );
  }
  if (!user.emailVerified || !isAdminEmail(user.email)) {
    throw new Error(
      `Akun Google (${user.email || 'tidak diketahui'}) bukan administrator terverifikasi (${ADMIN_EMAILS.join(', ')}).`
    );
  }
  return user.uid;
}

function stripProjectMeta(
  raw: Record<string, unknown>
): ProjectItem & { sortOrder?: number } {
  return {
    id: String(raw.id || ''),
    slug: String(raw.slug || ''),
    title: String(raw.title || ''),
    category: raw.category as ProjectItem['category'],
    year: String(raw.year || '2027'),
    status: String(raw.status || ''),
    shortDescription: String(raw.shortDescription || ''),
    thumbnailUrl: String(raw.thumbnailUrl || ''),
    overview: String(raw.overview || ''),
    problemStatement: String(raw.problemStatement || ''),
    objectives: Array.isArray(raw.objectives)
      ? raw.objectives.map(String)
      : [],
    howItWorks: String(raw.howItWorks || ''),
    components: Array.isArray(raw.components)
      ? (raw.components as ProjectItem['components'])
      : [],
    developmentProcess: Array.isArray(raw.developmentProcess)
      ? (raw.developmentProcess as ProjectItem['developmentProcess'])
      : [],
    galleryImages: Array.isArray(raw.galleryImages)
      ? raw.galleryImages.map(String)
      : [],
    videoUrl: String(raw.videoUrl || ''),
    resultsOutcomes: String(raw.resultsOutcomes || ''),
    featuredOnLanding: Boolean(raw.featuredOnLanding),
    sortOrder: typeof raw.sortOrder === 'number' ? raw.sortOrder : 0,
  };
}

function stripDocMeta(
  raw: Record<string, unknown>
): DocumentationItem & { sortOrder?: number } {
  return {
    id: String(raw.id || ''),
    title: String(raw.title || ''),
    type: raw.type as DocumentationItem['type'],
    category: raw.category as DocumentationItem['category'],
    date: String(raw.date || ''),
    description: String(raw.description || ''),
    imageUrl: String(raw.imageUrl || ''),
    externalUrl: String(raw.externalUrl || ''),
    featuredOnLanding: Boolean(raw.featuredOnLanding),
    sortOrder: typeof raw.sortOrder === 'number' ? raw.sortOrder : 0,
  };
}

function buildContentFromSnapshots(params: {
  landingData: Record<string, unknown> | null;
  aboutData: Record<string, unknown> | null;
  studioData?: Record<string, unknown> | null;
  projectDocs: Array<Record<string, unknown>>;
  docDocs: Array<Record<string, unknown>>;
}): SiteContent {
  const hasAnyCloudData =
    params.landingData !== null ||
    params.aboutData !== null ||
    Boolean(params.studioData) ||
    params.projectDocs.length > 0 ||
    params.docDocs.length > 0;

  if (!hasAnyCloudData) {
    return normalizeSiteContent(DEFAULT_SITE_CONTENT);
  }

  const projects = params.projectDocs
    .map(stripProjectMeta)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map(({ sortOrder: _s, ...proj }) => proj);

  const documentation = params.docDocs
    .map(stripDocMeta)
    .sort((a, b) => {
      const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return b.date.localeCompare(a.date);
    })
    .map(({ sortOrder: _s, ...item }) => item);

  return normalizeSiteContent({
    landing: params.landingData
      ? (params.landingData as unknown as LandingConfig)
      : undefined,
    about: params.aboutData
      ? (params.aboutData as unknown as AboutConfig)
      : undefined,
    studio: params.studioData
      ? (params.studioData as unknown as StudioConfig)
      : undefined,
    projects: projects.length > 0 || params.landingData !== null ? projects : undefined,
    documentation:
      documentation.length > 0 || params.landingData !== null
        ? documentation
        : undefined,
  });
}

export async function fetchSiteContentFromFirestore(): Promise<{
  content: SiteContent;
  isSeeded: boolean;
}> {
  let landingData: Record<string, unknown> | null = null;
  let aboutData: Record<string, unknown> | null = null;
  let studioData: Record<string, unknown> | null = null;
  const projectDocs: Array<Record<string, unknown>> = [];
  const docDocs: Array<Record<string, unknown>> = [];

  try {
    const landingSnap = await getDoc(doc(db, 'site_config', 'landing'));
    if (landingSnap.exists()) {
      landingData = landingSnap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_config/landing');
  }

  try {
    const aboutSnap = await getDoc(doc(db, 'site_config', 'about'));
    if (aboutSnap.exists()) {
      aboutData = aboutSnap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_config/about');
  }

  try {
    const studioSnap = await getDoc(doc(db, 'site_config', 'studio'));
    if (studioSnap.exists()) {
      studioData = studioSnap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_config/studio');
  }

  try {
    const q = query(
      collection(db, 'projects'),
      where('visibility', '==', 'public')
    );
    const snap = await getDocs(q);
    snap.forEach((d) => projectDocs.push(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }

  try {
    const q = query(
      collection(db, 'documentation'),
      where('visibility', '==', 'public')
    );
    const snap = await getDocs(q);
    snap.forEach((d) => docDocs.push(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'documentation');
  }

  const isSeeded = landingData !== null && aboutData !== null;
  return {
    content: buildContentFromSnapshots({
      landingData,
      aboutData,
      studioData,
      projectDocs,
      docDocs,
    }),
    isSeeded,
  };
}

export function subscribeSiteContent(
  onUpdate: (content: SiteContent, isSeeded: boolean) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  let landingData: Record<string, unknown> | null = null;
  let aboutData: Record<string, unknown> | null = null;
  let studioData: Record<string, unknown> | null = null;
  let projectDocs: Array<Record<string, unknown>> = [];
  let docDocs: Array<Record<string, unknown>> = [];
  let readyFlags = {
    landing: false,
    about: false,
    studio: false,
    projects: false,
    docs: false,
  };

  const emit = () => {
    if (
      !readyFlags.landing ||
      !readyFlags.about ||
      !readyFlags.studio ||
      !readyFlags.projects ||
      !readyFlags.docs
    ) {
      return;
    }
    const isSeeded = landingData !== null && aboutData !== null;
    onUpdate(
      buildContentFromSnapshots({
        landingData,
        aboutData,
        studioData,
        projectDocs,
        docDocs,
      }),
      isSeeded
    );
  };

  const reportError = (err: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      if (onError && wrapped instanceof Error) {
        onError(wrapped);
      }
    }
  };

  const unsubLanding = onSnapshot(
    doc(db, 'site_config', 'landing'),
    (snap) => {
      landingData = snap.exists() ? snap.data() : null;
      readyFlags.landing = true;
      emit();
    },
    (err) => reportError(err, OperationType.GET, 'site_config/landing')
  );

  const unsubAbout = onSnapshot(
    doc(db, 'site_config', 'about'),
    (snap) => {
      aboutData = snap.exists() ? snap.data() : null;
      readyFlags.about = true;
      emit();
    },
    (err) => reportError(err, OperationType.GET, 'site_config/about')
  );

  const unsubStudio = onSnapshot(
    doc(db, 'site_config', 'studio'),
    (snap) => {
      studioData = snap.exists() ? snap.data() : null;
      readyFlags.studio = true;
      emit();
    },
    (err) => reportError(err, OperationType.GET, 'site_config/studio')
  );

  const unsubProjects = onSnapshot(
    query(collection(db, 'projects'), where('visibility', '==', 'public')),
    (snap) => {
      projectDocs = snap.docs.map((d) => d.data());
      readyFlags.projects = true;
      emit();
    },
    (err) => reportError(err, OperationType.LIST, 'projects')
  );

  const unsubDocs = onSnapshot(
    query(collection(db, 'documentation'), where('visibility', '==', 'public')),
    (snap) => {
      docDocs = snap.docs.map((d) => d.data());
      readyFlags.docs = true;
      emit();
    },
    (err) => reportError(err, OperationType.LIST, 'documentation')
  );

  return () => {
    unsubLanding();
    unsubAbout();
    unsubStudio();
    unsubProjects();
    unsubDocs();
  };
}

export async function ensureFirestoreSeeded(
  fallbackContent?: SiteContent
): Promise<boolean> {
  const uid = requireAdminUid();
  const base = normalizeSiteContent(fallbackContent || DEFAULT_SITE_CONTENT);
  let seededAnything = false;

  try {
    const landingRef = doc(db, 'site_config', 'landing');
    const landingSnap = await getDoc(landingRef);
    if (!landingSnap.exists()) {
      const safeLanding = sanitizeLandingPayload(base.landing);
      await setDoc(landingRef, {
        visibility: 'public',
        ...safeLanding,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      seededAnything = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/landing');
  }

  try {
    const aboutRef = doc(db, 'site_config', 'about');
    const aboutSnap = await getDoc(aboutRef);
    if (!aboutSnap.exists()) {
      const safeAbout = sanitizeAboutPayload(base.about);
      await setDoc(aboutRef, {
        visibility: 'public',
        ...safeAbout,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      seededAnything = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/about');
  }

  let existingProjectCount = 0;
  try {
    const snap = await getDocs(
      query(collection(db, 'projects'), where('visibility', '==', 'public'))
    );
    existingProjectCount = snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }

  if (existingProjectCount === 0) {
    for (let i = 0; i < base.projects.length; i++) {
      const safeProj = sanitizeProjectPayload(base.projects[i], i);
      try {
        await setDoc(doc(db, 'projects', safeProj.id), {
          visibility: 'public',
          ...safeProj,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        seededAnything = true;
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `projects/${safeProj.id}`
        );
      }
    }
  }

  let existingDocCount = 0;
  try {
    const snap = await getDocs(
      query(collection(db, 'documentation'), where('visibility', '==', 'public'))
    );
    existingDocCount = snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'documentation');
  }

  if (existingDocCount === 0) {
    for (let i = 0; i < base.documentation.length; i++) {
      const safeDoc = sanitizeDocumentationPayload(base.documentation[i], i);
      try {
        await setDoc(doc(db, 'documentation', safeDoc.id), {
          visibility: 'public',
          ...safeDoc,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        seededAnything = true;
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `documentation/${safeDoc.id}`
        );
      }
    }
  }

  return seededAnything;
}

export async function saveLandingToFirestore(
  landing: LandingConfig,
  currentContent: SiteContent
): Promise<SiteContent> {
  const uid = requireAdminUid();
  await ensureFirestoreSeeded(currentContent);
  const safeLanding = sanitizeLandingPayload(landing);
  const ref = doc(db, 'site_config', 'landing');

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...safeLanding,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        visibility: 'public',
        ...safeLanding,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/landing');
  }

  return normalizeSiteContent({ ...currentContent, landing: safeLanding });
}

export async function saveAboutToFirestore(
  about: AboutConfig,
  currentContent: SiteContent
): Promise<SiteContent> {
  const uid = requireAdminUid();
  await ensureFirestoreSeeded(currentContent);
  const safeAbout = sanitizeAboutPayload(about);
  const ref = doc(db, 'site_config', 'about');

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...safeAbout,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        visibility: 'public',
        ...safeAbout,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/about');
  }

  return normalizeSiteContent({ ...currentContent, about: safeAbout });
}

export async function saveStudioToFirestore(
  studio: StudioConfig,
  currentContent: SiteContent
): Promise<SiteContent> {
  const uid = requireAdminUid();
  await ensureFirestoreSeeded(currentContent);
  const safeStudio = sanitizeStudioPayload(studio);
  const ref = doc(db, 'site_config', 'studio');

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...safeStudio,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        visibility: 'public',
        ...safeStudio,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/studio');
  }

  return normalizeSiteContent({ ...currentContent, studio: safeStudio });
}

export async function upsertProjectToFirestore(
  project: Omit<ProjectItem, 'id' | 'slug'> & { id?: string; slug?: string },
  currentContent: SiteContent
): Promise<{ content: SiteContent; project: ProjectItem }> {
  const uid = requireAdminUid();
  await ensureFirestoreSeeded(currentContent);

  const isExisting = Boolean(
    project.id && currentContent.projects.some((p) => p.id === project.id)
  );
  const existingIdx = isExisting
    ? currentContent.projects.findIndex((p) => p.id === project.id)
    : currentContent.projects.length;

  const prepared: ProjectItem = {
    ...project,
    id:
      project.id && project.id.trim()
        ? project.id.trim()
        : slugifyFirestoreId(project.title || 'project', 'proj'),
    slug:
      project.slug && project.slug.trim()
        ? project.slug.trim()
        : slugifyFirestoreId(project.title || 'project', 'proj'),
  };

  const safeWithSort = sanitizeProjectPayload(prepared, Math.max(0, existingIdx));
  const ref = doc(db, 'projects', safeWithSort.id);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { id: _id, ...mutableFields } = safeWithSort;
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        visibility: 'public',
        ...safeWithSort,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      `projects/${safeWithSort.id}`
    );
  }

  const { sortOrder: _sortOrder, ...savedProject } = safeWithSort;
  const nextProjects = isExisting
    ? currentContent.projects.map((p) =>
        p.id === savedProject.id ? savedProject : p
      )
    : [...currentContent.projects, savedProject];

  return {
    content: normalizeSiteContent({ ...currentContent, projects: nextProjects }),
    project: savedProject,
  };
}

export async function deleteProjectFromFirestore(
  id: string,
  currentContent: SiteContent
): Promise<SiteContent> {
  requireAdminUid();
  await ensureFirestoreSeeded(currentContent);
  try {
    await deleteDoc(doc(db, 'projects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projects/${id}`);
  }
  return normalizeSiteContent({
    ...currentContent,
    projects: currentContent.projects.filter((p) => p.id !== id),
  });
}

export async function upsertDocumentationToFirestore(
  item: Omit<DocumentationItem, 'id'> & { id?: string },
  currentContent: SiteContent
): Promise<{ content: SiteContent; item: DocumentationItem }> {
  const uid = requireAdminUid();
  await ensureFirestoreSeeded(currentContent);

  const isExisting = Boolean(
    item.id && currentContent.documentation.some((d) => d.id === item.id)
  );
  const existingIdx = isExisting
    ? currentContent.documentation.findIndex((d) => d.id === item.id)
    : 0;

  const prepared: DocumentationItem = {
    ...item,
    id:
      item.id && item.id.trim()
        ? item.id.trim()
        : slugifyFirestoreId(item.title || 'doc', 'doc'),
  };

  const safeWithSort = sanitizeDocumentationPayload(
    prepared,
    Math.max(0, existingIdx)
  );
  const ref = doc(db, 'documentation', safeWithSort.id);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { id: _id, ...mutableFields } = safeWithSort;
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        visibility: 'public',
        ...safeWithSort,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      `documentation/${safeWithSort.id}`
    );
  }

  const { sortOrder: _sortOrder, ...savedDoc } = safeWithSort;
  const nextDocs = isExisting
    ? currentContent.documentation.map((d) =>
        d.id === savedDoc.id ? savedDoc : d
      )
    : [savedDoc, ...currentContent.documentation];

  return {
    content: normalizeSiteContent({ ...currentContent, documentation: nextDocs }),
    item: savedDoc,
  };
}

export async function deleteDocumentationFromFirestore(
  id: string,
  currentContent: SiteContent
): Promise<SiteContent> {
  requireAdminUid();
  await ensureFirestoreSeeded(currentContent);
  try {
    await deleteDoc(doc(db, 'documentation', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `documentation/${id}`);
  }
  return normalizeSiteContent({
    ...currentContent,
    documentation: currentContent.documentation.filter((d) => d.id !== id),
  });
}

function readRawFileAsDataUrl(file: File): Promise<string> {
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

async function compressImageDataUrlForFirestore(
  rawDataUrl: string,
  mimeType: string
): Promise<{ dataUrl: string; mimeType: (typeof ALLOWED_MEDIA_MIME_TYPES)[number] }> {
  const normalizedMime = mimeType.toLowerCase().trim();
  const safeTargetLength = MAX_MEDIA_DATA_URL_LENGTH - 30000; // 720KB buffer below 750KB rules limit

  if (
    normalizedMime === 'image/svg+xml' &&
    rawDataUrl.length <= safeTargetLength
  ) {
    return { dataUrl: rawDataUrl, mimeType: 'image/svg+xml' };
  }

  if (
    rawDataUrl.length <= 450000 &&
    ALLOWED_MEDIA_MIME_TYPES.includes(
      normalizedMime as (typeof ALLOWED_MEDIA_MIME_TYPES)[number]
    )
  ) {
    return {
      dataUrl: rawDataUrl,
      mimeType: normalizedMime as (typeof ALLOWED_MEDIA_MIME_TYPES)[number],
    };
  }

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () =>
      reject(
        new Error(
          'Format gambar tidak dapat dibaca peramban. Gunakan JPG, PNG, WebP, atau SVG.'
        )
      );
    img.src = rawDataUrl;
  });

  const naturalW = img.naturalWidth || img.width || 800;
  const naturalH = img.naturalHeight || img.height || 600;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tidak dapat memproses kompresi gambar di peramban.');
  }

  for (const step of IMAGE_COMPRESSION_STEPS) {
    const { width: targetW, height: targetH } = computeScaledDimensions(
      naturalW,
      naturalH,
      step.maxDim
    );
    canvas.width = targetW;
    canvas.height = targetH;
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const webpUrl = canvas.toDataURL('image/webp', step.quality);
    if (
      webpUrl.startsWith('data:image/webp') &&
      webpUrl.length <= safeTargetLength
    ) {
      return { dataUrl: webpUrl, mimeType: 'image/webp' };
    }

    const jpegUrl = canvas.toDataURL('image/jpeg', step.quality);
    if (
      jpegUrl.startsWith('data:image/jpeg') &&
      jpegUrl.length <= safeTargetLength
    ) {
      return { dataUrl: jpegUrl, mimeType: 'image/jpeg' };
    }
  }

  throw new Error(
    'Ukuran gambar masih terlalu besar setelah kompresi otomatis (maks ~550KB). Pilih foto dengan resolusi lebih kecil.'
  );
}

export async function uploadImageToFirestore(file: File): Promise<string> {
  const uid = requireAdminUid();
  const rawDataUrl = await readRawFileAsDataUrl(file);
  const { dataUrl, mimeType } = await compressImageDataUrlForFirestore(
    rawDataUrl,
    file.type || 'image/png'
  );
  const safeBaseName = (file.name || '').trim() || 'image.png';
  const mediaId = slugifyFirestoreId(
    `${safeBaseName.replace(/\.[^.]+$/, '')}-${Date.now()}`,
    'media'
  );

  try {
    await setDoc(doc(db, 'site_media', mediaId), {
      visibility: 'public',
      id: mediaId,
      fileName: safeBaseName.slice(0, 200),
      mimeType,
      dataUrl,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `site_media/${mediaId}`);
  }

  const refUrl = `${MEDIA_PREFIX}${mediaId}`;
  mediaDataCache.set(refUrl, dataUrl);
  return refUrl;
}

export function getCachedMediaUrl(url: string): string | null {
  if (!url.startsWith(MEDIA_PREFIX)) return url;
  return mediaDataCache.get(url) ?? null;
}

export async function resolveMediaUrl(url: string): Promise<string> {
  if (!url || !url.startsWith(MEDIA_PREFIX)) return url;
  const cached = mediaDataCache.get(url);
  if (cached) return cached;

  const mediaId = url.slice(MEDIA_PREFIX.length);
  if (!mediaId) return '';

  try {
    const snap = await getDoc(doc(db, 'site_media', mediaId));
    if (snap.exists()) {
      const dataUrl = String(snap.data().dataUrl || '');
      if (dataUrl) {
        mediaDataCache.set(url, dataUrl);
        return dataUrl;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `site_media/${mediaId}`);
  }
  return '';
}

export async function importSiteContentToFirestore(
  rawContent: SiteContent
): Promise<SiteContent> {
  const uid = requireAdminUid();
  const normalized = normalizeSiteContent(rawContent);
  const safeLanding = sanitizeLandingPayload(normalized.landing);
  const safeAbout = sanitizeAboutPayload(normalized.about);

  try {
    const landingRef = doc(db, 'site_config', 'landing');
    const landingSnap = await getDoc(landingRef);
    if (landingSnap.exists()) {
      await updateDoc(landingRef, { ...safeLanding, updatedAt: serverTimestamp() });
    } else {
      await setDoc(landingRef, {
        visibility: 'public',
        ...safeLanding,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/landing');
  }

  try {
    const aboutRef = doc(db, 'site_config', 'about');
    const aboutSnap = await getDoc(aboutRef);
    if (aboutSnap.exists()) {
      await updateDoc(aboutRef, { ...safeAbout, updatedAt: serverTimestamp() });
    } else {
      await setDoc(aboutRef, {
        visibility: 'public',
        ...safeAbout,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/about');
  }

  const safeStudio = sanitizeStudioPayload(normalized.studio);
  try {
    const studioRef = doc(db, 'site_config', 'studio');
    const studioSnap = await getDoc(studioRef);
    if (studioSnap.exists()) {
      await updateDoc(studioRef, { ...safeStudio, updatedAt: serverTimestamp() });
    } else {
      await setDoc(studioRef, {
        visibility: 'public',
        ...safeStudio,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/studio');
  }

  const nextProjectIds = new Set<string>();
  for (let i = 0; i < normalized.projects.length; i++) {
    const safeProj = sanitizeProjectPayload(normalized.projects[i], i);
    nextProjectIds.add(safeProj.id);
    const ref = doc(db, 'projects', safeProj.id);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const { id: _id, ...mutableFields } = safeProj;
        await updateDoc(ref, { ...mutableFields, updatedAt: serverTimestamp() });
      } else {
        await setDoc(ref, {
          visibility: 'public',
          ...safeProj,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `projects/${safeProj.id}`);
    }
  }

  const nextDocIds = new Set<string>();
  for (let i = 0; i < normalized.documentation.length; i++) {
    const safeDoc = sanitizeDocumentationPayload(normalized.documentation[i], i);
    nextDocIds.add(safeDoc.id);
    const ref = doc(db, 'documentation', safeDoc.id);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const { id: _id, ...mutableFields } = safeDoc;
        await updateDoc(ref, { ...mutableFields, updatedAt: serverTimestamp() });
      } else {
        await setDoc(ref, {
          visibility: 'public',
          ...safeDoc,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `documentation/${safeDoc.id}`
      );
    }
  }

  return normalized;
}
