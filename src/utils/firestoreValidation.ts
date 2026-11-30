import type {
  AboutConfig,
  DocumentationCategory,
  DocumentationItem,
  DocumentationType,
  LandingConfig,
  OledPatternType,
  ProjectCategory,
  ProjectItem,
} from '../types.ts';

export const FIRESTORE_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const MAX_ID_LENGTH = 128;
export const MAX_MEDIA_DATA_URL_LENGTH = 750000;
export const ALLOWED_MEDIA_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
] as const;

export const ALLOWED_PROJECT_CATEGORIES: ProjectCategory[] = [
  'IoT & ESP32',
  'Robotics',
  'Electronics',
  'Embedded Systems',
];

export const ALLOWED_DOC_TYPES: DocumentationType[] = [
  'photo',
  'youtube',
  'instagram',
];

export const ALLOWED_DOC_CATEGORIES: DocumentationCategory[] = [
  'Activity',
  'Workshop',
  'Event',
  'Development',
];

export const ALLOWED_OLED_PATTERNS: OledPatternType[] = [
  'smiley',
  'wink',
  'robot',
  'heart',
  'wave',
];

export function isValidFirestoreId(value: string): boolean {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= MAX_ID_LENGTH &&
    FIRESTORE_ID_PATTERN.test(value)
  );
}

export function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function slugifyFirestoreId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  if (cleaned && FIRESTORE_ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export function sanitizeLandingPayload(landing: LandingConfig): LandingConfig {
  return {
    heroKicker: clampString(landing.heroKicker, 200) || 'VECTOR',
    heroImageUrl:
      clampString(landing.heroImageUrl, 2048) || '/images/hero-vector-lab.svg',
    heroHeadline: clampString(landing.heroHeadline, 300) || 'VECTOR',
    heroSubheadline: clampString(landing.heroSubheadline, 2000),
    introSectionTitle: clampString(landing.introSectionTitle, 300) || 'VECTOR',
    introSectionBody: clampString(landing.introSectionBody, 3000),
    disciplines: (Array.isArray(landing.disciplines) ? landing.disciplines : [])
      .slice(0, 12)
      .map((d, i) => ({
        index: clampString(d.index, 20) || String(i + 1).padStart(2, '0'),
        title: clampString(d.title, 150) || 'Bidang',
        description: clampString(d.description, 1000),
      })),
    featuredProjectsTitle: clampString(landing.featuredProjectsTitle, 200),
    featuredProjectsSubtitle: clampString(landing.featuredProjectsSubtitle, 1000),
    featuredDocsTitle: clampString(landing.featuredDocsTitle, 200),
    featuredDocsSubtitle: clampString(landing.featuredDocsSubtitle, 1000),
    previewPhotos: (
      Array.isArray(landing.previewPhotos) ? landing.previewPhotos : []
    )
      .slice(0, 24)
      .map((p, i) => ({
        id: isValidFirestoreId(p.id) ? p.id : `lp-${i + 1}-${Date.now()}`,
        imageUrl: clampString(p.imageUrl, 2048),
        caption: clampString(p.caption, 300),
        categoryLabel: clampString(p.categoryLabel, 80) || 'Aktivitas',
      })),
    ctaKicker: clampString(landing.ctaKicker, 200),
    ctaTitle: clampString(landing.ctaTitle, 300),
    ctaBody: clampString(landing.ctaBody, 2000),
  };
}

export function sanitizeAboutPayload(about: AboutConfig): AboutConfig {
  const rawSlug = clampString(about.keychainProjectSlug, 128);
  const safeSlug =
    rawSlug === '' || isValidFirestoreId(rawSlug)
      ? rawSlug
      : slugifyFirestoreId(rawSlug, 'keychain');

  const safeOled = (
    Array.isArray(about.oledScreens) ? about.oledScreens : []
  )
    .slice(0, 12)
    .map((s) => ({
      label: clampString(s.label, 80) || 'Smiley',
      pattern: ALLOWED_OLED_PATTERNS.includes(s.pattern) ? s.pattern : 'smiley',
    }));

  if (safeOled.length === 0) {
    safeOled.push({ label: 'Smiley', pattern: 'smiley' });
  }

  return {
    introTitle: clampString(about.introTitle, 300) || 'VECTOR',
    introParagraph1: clampString(about.introParagraph1, 3000),
    introParagraph2: clampString(about.introParagraph2, 3000),
    charterPeriodLabel: clampString(about.charterPeriodLabel, 200),
    organizationName: clampString(about.organizationName, 150) || 'VECTOR',
    chairpersonName: clampString(about.chairpersonName, 150),
    coreFocus: clampString(about.coreFocus, 250),
    primaryPlatform: clampString(about.primaryPlatform, 250),
    footerDescription: clampString(about.footerDescription, 1500),
    possibilities: (
      Array.isArray(about.possibilities) ? about.possibilities : []
    )
      .slice(0, 20)
      .map((item, i) => ({
        id: isValidFirestoreId(item.id) ? item.id : `poss-${i + 1}`,
        title: clampString(item.title, 200),
        summary: clampString(item.summary, 1500),
        focus: clampString(item.focus, 200),
        hardware: clampString(item.hardware, 400),
      })),
    roadmapStages: (
      Array.isArray(about.roadmapStages) ? about.roadmapStages : []
    )
      .slice(0, 20)
      .map((st, i) => ({
        stage: clampString(st.stage, 20) || String(i + 1).padStart(2, '0'),
        title: clampString(st.title, 200),
        duration: clampString(st.duration, 100),
        summary: clampString(st.summary, 1500),
        topics: (Array.isArray(st.topics) ? st.topics : [])
          .map((t) => clampString(t, 400))
          .filter(Boolean)
          .slice(0, 20),
      })),
    keychainTitle: clampString(about.keychainTitle, 300),
    keychainDescription: clampString(about.keychainDescription, 3000),
    keychainProjectSlug: safeSlug,
    oledScreens: safeOled,
    workPrograms: (
      Array.isArray(about.workPrograms) ? about.workPrograms : []
    )
      .slice(0, 20)
      .map((wp, i) => ({
        number: clampString(wp.number, 20) || String(i + 1).padStart(2, '0'),
        title: clampString(wp.title, 300),
        period: clampString(wp.period, 120),
        mentor: clampString(wp.mentor, 150),
        objectives: clampString(wp.objectives, 2000),
        outcomes: clampString(wp.outcomes, 2000),
      })),
    workProgramPdfUrl: clampString(about.workProgramPdfUrl, 2048),
  };
}

export function sanitizeProjectPayload(
  project: ProjectItem,
  sortOrder = 0
): ProjectItem & { sortOrder: number } {
  const id = isValidFirestoreId(project.id)
    ? project.id
    : slugifyFirestoreId(project.title || 'project', 'proj');
  const slug = isValidFirestoreId(project.slug)
    ? project.slug
    : slugifyFirestoreId(project.title || id, 'proj');
  const category = ALLOWED_PROJECT_CATEGORIES.includes(project.category)
    ? project.category
    : 'IoT & ESP32';

  return {
    id,
    slug,
    title: clampString(project.title, 200) || 'Proyek VECTOR',
    category,
    year: clampString(project.year, 20) || '2027',
    status: clampString(project.status, 100) || 'Prototipe',
    shortDescription:
      clampString(project.shortDescription, 1000) || 'Proyek teknik VECTOR.',
    thumbnailUrl: clampString(project.thumbnailUrl, 2048),
    overview: clampString(project.overview, 5000),
    problemStatement: clampString(project.problemStatement, 5000),
    objectives: (Array.isArray(project.objectives) ? project.objectives : [])
      .map((o) => clampString(o, 500))
      .filter(Boolean)
      .slice(0, 20),
    howItWorks: clampString(project.howItWorks, 5000),
    components: (Array.isArray(project.components) ? project.components : [])
      .slice(0, 40)
      .map((c) => ({
        name: clampString(c.name, 200),
        role: clampString(c.role, 400),
      }))
      .filter((c) => c.name.length > 0),
    developmentProcess: (
      Array.isArray(project.developmentProcess) ? project.developmentProcess : []
    )
      .slice(0, 25)
      .map((s) => ({
        step: clampString(s.step, 200),
        detail: clampString(s.detail, 1000),
      }))
      .filter((s) => s.step.length > 0),
    galleryImages: (
      Array.isArray(project.galleryImages) ? project.galleryImages : []
    )
      .map((g) => clampString(g, 2048))
      .filter(Boolean)
      .slice(0, 20),
    videoUrl: clampString(project.videoUrl, 2048),
    resultsOutcomes: clampString(project.resultsOutcomes, 5000),
    featuredOnLanding: Boolean(project.featuredOnLanding),
    sortOrder,
  };
}

export function sanitizeDocumentationPayload(
  item: DocumentationItem,
  sortOrder = 0
): DocumentationItem & { sortOrder: number } {
  const id = isValidFirestoreId(item.id)
    ? item.id
    : slugifyFirestoreId(item.title || 'doc', 'doc');
  const type = ALLOWED_DOC_TYPES.includes(item.type) ? item.type : 'photo';
  const category = ALLOWED_DOC_CATEGORIES.includes(item.category)
    ? item.category
    : 'Activity';

  return {
    id,
    title: clampString(item.title, 200) || 'Dokumentasi VECTOR',
    type,
    category,
    date: clampString(item.date, 32) || new Date().toISOString().slice(0, 10),
    description: clampString(item.description, 3000),
    imageUrl: clampString(item.imageUrl, 2048),
    externalUrl: clampString(item.externalUrl, 2048),
    featuredOnLanding: Boolean(item.featuredOnLanding),
    sortOrder,
  };
}

export function sanitizeIdeaInput(authorName: string, description: string): {
  authorName: string;
  description: string;
} {
  const safeAuthor = clampString(authorName, 80);
  const safeDesc = clampString(description, 1200);

  if (safeAuthor.length < 1) {
    throw new Error('Nama wajib diisi.');
  }
  if (safeDesc.length < 3) {
    throw new Error('Deskripsi ide minimal terdiri dari 3 karakter.');
  }
  return {
    authorName: safeAuthor,
    description: safeDesc,
  };
}

export function sortIdeasByTopUpvotes<
  T extends { upvotes: number; netScore: number; createdAtMs: number }
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (b.upvotes !== a.upvotes) {
      return b.upvotes - a.upvotes;
    }
    if (b.netScore !== a.netScore) {
      return b.netScore - a.netScore;
    }
    return b.createdAtMs - a.createdAtMs;
  });
}

