import type { ProjectItem, SiteContent } from '../types.ts';

export const CANONICAL_ORIGIN = 'https://vectorypvdp.vercel.app';
export const DEFAULT_OG_IMAGE_PATH =
  '/src/assets/images/hero_vector_robotics_workshop_1796231292950.jpg';

export type SeoRoute =
  | { page: 'home' }
  | { page: 'projects' }
  | { page: 'project-detail'; slug: string }
  | { page: 'ideas' }
  | { page: 'documentation' }
  | { page: 'about' };

export interface ResolvedSeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article';
  ogImageUrl: string;
  structuredData: Record<string, unknown>;
}

const VERCEL_PRODUCTION_HOSTS = new Set([
  'vectorypvdp.vercel.app',
  'website-vector-sma-ypvdp.vercel.app',
]);

export function resolveSiteOrigin(currentOrigin?: string): string {
  if (!currentOrigin) {
    return CANONICAL_ORIGIN;
  }
  try {
    const parsed = new URL(currentOrigin);
    if (VERCEL_PRODUCTION_HOSTS.has(parsed.hostname.toLowerCase())) {
      return CANONICAL_ORIGIN;
    }
    return parsed.origin;
  } catch {
    return CANONICAL_ORIGIN;
  }
}

export function buildCanonicalUrl(pathname: string, currentOrigin?: string): string {
  const origin = resolveSiteOrigin(currentOrigin);
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const normalizedPath = cleanPath === '/' ? '/' : cleanPath.replace(/\/+$/, '');
  return `${origin}${normalizedPath}`;
}

export function resolveAbsoluteAssetUrl(
  assetUrl: string | undefined,
  currentOrigin?: string
): string {
  const origin = resolveSiteOrigin(currentOrigin);
  const trimmed = (assetUrl || '').trim();
  if (!trimmed || trimmed.startsWith('media://') || trimmed.startsWith('data:')) {
    return `${origin}${DEFAULT_OG_IMAGE_PATH}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${origin}${normalizedPath}`;
}

function clampDescription(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= 160) return clean;
  return `${clean.slice(0, 157).trimEnd()}...`;
}

export function buildBaseOrganizationSchema(origin: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: 'VECTOR SMA YPVDP',
        alternateName: [
          'VECTOR — Vidatra Engineering, Coding, Technology of Robotics',
          'Ekstrakurikuler VECTOR SMA YPVDP',
        ],
        url: `${origin}/`,
        inLanguage: 'id-ID',
        description:
          'Pusat digital resmi ekstrakurikuler VECTOR SMA YPVDP di bidang elektronika, pemrograman ESP32, IoT, dan robotika siswa.',
      },
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: 'VECTOR SMA YPVDP',
        alternateName: 'Vidatra Engineering, Coding, Technology of Robotics',
        url: `${origin}/`,
        logo: `${origin}/assets/aistudio/IMG-20261121-WA0000_3ca5ff4c.jpg`,
        parentOrganization: {
          '@type': 'HighSchool',
          name: 'SMA YPVDP',
        },
        knowsAbout: [
          'Robotika Siswa',
          'Internet of Things (IoT)',
          'Mikrokontroler ESP32',
          'Elektronika Dasar',
          'Pemrograman Tertanam',
        ],
      },
    ],
  };
}

export function resolveRouteSeo(
  route: SeoRoute,
  content?: SiteContent | null,
  activeProject?: ProjectItem,
  currentOrigin?: string
): ResolvedSeoMetadata {
  const origin = resolveSiteOrigin(currentOrigin);
  const fallbackImage = resolveAbsoluteAssetUrl(
    content?.landing.heroImageUrl,
    origin
  );

  switch (route.page) {
    case 'projects': {
      const count = content?.projects.length ?? 4;
      return {
        title: 'Proyek Robotika & IoT — VECTOR SMA YPVDP',
        description: clampDescription(
          `Jelajahi ${count} proyek robotika, mikrokontroler ESP32, elektronika, dan IoT karya siswa ekstrakurikuler VECTOR SMA YPVDP.`
        ),
        canonicalUrl: buildCanonicalUrl('/projects', origin),
        ogType: 'website',
        ogImageUrl: fallbackImage,
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Proyek Robotika & IoT — VECTOR SMA YPVDP',
          url: buildCanonicalUrl('/projects', origin),
          isPartOf: { '@id': `${origin}/#website` },
        },
      };
    }

    case 'project-detail': {
      const title = activeProject
        ? `${activeProject.title} — VECTOR SMA YPVDP`
        : 'Detail Proyek — VECTOR SMA YPVDP';
      const desc = activeProject
        ? clampDescription(
            `${activeProject.shortDescription} Karya anggota ekstrakurikuler VECTOR SMA YPVDP.`
          )
        : 'Dokumentasi teknis proyek rekayasa, elektronika, IoT, dan robotika siswa VECTOR SMA YPVDP.';
      const canonicalUrl = buildCanonicalUrl(`/projects/${route.slug}`, origin);
      const ogImageUrl = resolveAbsoluteAssetUrl(
        activeProject?.thumbnailUrl || content?.landing.heroImageUrl,
        origin
      );
      return {
        title,
        description: desc,
        canonicalUrl,
        ogType: 'article',
        ogImageUrl,
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: activeProject?.title || 'Proyek VECTOR SMA YPVDP',
          description: desc,
          url: canonicalUrl,
          creator: {
            '@type': 'Organization',
            name: 'VECTOR SMA YPVDP',
          },
          isPartOf: { '@id': `${origin}/#website` },
        },
      };
    }

    case 'ideas': {
      return {
        title: 'Board of Ideas — Inovasi Siswa VECTOR SMA YPVDP',
        description: clampDescription(
          'Papan ide terbuka bagi siswa SMA YPVDP dan pengunjung untuk mengusulkan dan memberi suara pada gagasan proyek teknologi VECTOR.'
        ),
        canonicalUrl: buildCanonicalUrl('/ideas', origin),
        ogType: 'website',
        ogImageUrl: fallbackImage,
        structuredData: buildBaseOrganizationSchema(origin),
      };
    }

    case 'documentation': {
      return {
        title: 'Dokumentasi & Galeri Kegiatan — VECTOR SMA YPVDP',
        description: clampDescription(
          'Arsip foto workshop laboratorium, video perakitan prototipe ESP32, dan dokumentasi kegiatan ekstrakurikuler VECTOR SMA YPVDP.'
        ),
        canonicalUrl: buildCanonicalUrl('/documentation', origin),
        ogType: 'website',
        ogImageUrl: fallbackImage,
        structuredData: buildBaseOrganizationSchema(origin),
      };
    }

    case 'about': {
      const chair = content?.about.chairpersonName || 'Radithya Archietilla';
      return {
        title: 'Tentang VECTOR SMA YPVDP — Profil & Program Kerja 2027',
        description: clampDescription(
          `Profil resmi ekstrakurikuler VECTOR SMA YPVDP, peta jalan belajar 5 tahap, dan Program Kerja Periode 2027 bersama Ketua ${chair}.`
        ),
        canonicalUrl: buildCanonicalUrl('/about', origin),
        ogType: 'website',
        ogImageUrl: fallbackImage,
        structuredData: buildBaseOrganizationSchema(origin),
      };
    }

    case 'home':
    default: {
      return {
        title: 'VECTOR SMA YPVDP — Ekstrakurikuler Robotika, IoT & Coding',
        description: clampDescription(
          'Website resmi VECTOR (Vidatra Engineering, Coding, Technology of Robotics) SMA YPVDP. Jelajahi proyek robotika, ESP32, IoT, dan karya siswa.'
        ),
        canonicalUrl: buildCanonicalUrl('/', origin),
        ogType: 'website',
        ogImageUrl: fallbackImage,
        structuredData: buildBaseOrganizationSchema(origin),
      };
    }
  }
}
