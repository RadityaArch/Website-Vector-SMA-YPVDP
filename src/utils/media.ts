import type {
  DocumentationCategory,
  DocumentationItem,
  ProjectCategory,
  ProjectItem,
} from '../types.ts';

export interface CompressionAttempt {
  maxDim: number;
  quality: number;
}

export const IMAGE_COMPRESSION_STEPS: readonly CompressionAttempt[] = [
  { maxDim: 1440, quality: 0.84 },
  { maxDim: 1200, quality: 0.76 },
  { maxDim: 960, quality: 0.68 },
  { maxDim: 760, quality: 0.58 },
  { maxDim: 560, quality: 0.48 },
] as const;

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDim: number
): { width: number; height: number } {
  const safeW = Math.max(1, width || 1);
  const safeH = Math.max(1, height || 1);
  const safeMax = Math.max(1, maxDim);
  const scale = Math.min(1, safeMax / Math.max(safeW, safeH));
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

export function formatReadableClientError(err: unknown, fallback = 'Operasi gagal dijalankan.'): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as {
      error?: string;
      operationType?: string;
      path?: string;
    };
    if (parsed && typeof parsed === 'object' && parsed.error) {
      if (parsed.error.toLowerCase().includes('permission') || parsed.error.toLowerCase().includes('insufficient')) {
        return `Akses Firebase ditolak (${parsed.operationType || 'write'} pada ${parsed.path || 'dokumen'}). Pastikan Anda sudah masuk menggunakan Google Admin terdaftar.`;
      }
      return `Gagal mengakses Firestore (${parsed.operationType || 'write'}): ${parsed.error}`;
    }
  } catch {
    // Plain string message
  }
  return raw;
}

export function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) {
        return vParam;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')
      ) {
        const candidate = parts[1];
        return /^[a-zA-Z0-9_-]{6,20}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getYouTubeEmbedUrl(url: string): string | null {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

export function isValidInstagramUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'instagram.com' && host !== 'instagr.am') {
      return false;
    }
    const parts = parsed.pathname.split('/').filter(Boolean);
    return parts.length >= 1;
  } catch {
    return false;
  }
}

export function createSlug(input: string): string {
  const normalized = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return normalized || 'vector-item';
}

export function filterProjectsByCategory(
  projects: ProjectItem[],
  category: 'All' | ProjectCategory
): ProjectItem[] {
  if (category === 'All') return projects;
  if (category === 'Featured') {
    const featured = projects.filter((p) => p.featuredOnLanding);
    return featured.length > 0 ? featured : projects.slice(0, 3);
  }
  return projects.filter((project) => project.category === category);
}

export function filterDocumentation(
  items: DocumentationItem[],
  filter: 'All' | DocumentationCategory | 'Videos'
): DocumentationItem[] {
  if (filter === 'All') return items;
  if (filter === 'Featured') {
    const featured = items.filter((item) => item.featuredOnLanding);
    return featured.length > 0 ? featured : items.slice(0, 3);
  }
  if (filter === 'Videos') {
    return items.filter((item) => item.type === 'youtube' || item.type === 'instagram');
  }
  return items.filter((item) => item.category === filter);
}

export function sortItemsByOrder<T extends { id: string }>(
  items: T[],
  orderIds?: string[]
): T[] {
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    return items;
  }
  const rank = new Map<string, number>();
  orderIds.forEach((id, idx) => {
    if (!rank.has(id)) rank.set(id, idx);
  });
  return [...items].sort((a, b) => {
    const ra = rank.get(a.id);
    const rb = rank.get(b.id);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return 0;
  });
}

export function moveItemInOrder(
  currentIds: string[],
  itemId: string,
  direction: 'up' | 'down'
): string[] {
  const idx = currentIds.indexOf(itemId);
  if (idx === -1) return currentIds;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= currentIds.length) return currentIds;
  const next = [...currentIds];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}

export function isAllowedImageMime(mimeType: string): boolean {
  return [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/svg+xml',
  ].includes(mimeType.toLowerCase());
}

export function computeVoteShare(upvotes: number, downvotes: number): number {
  const safeUp = Math.max(0, Math.floor(Number.isFinite(upvotes) ? upvotes : 0));
  const safeDown = Math.max(0, Math.floor(Number.isFinite(downvotes) ? downvotes : 0));
  const total = safeUp + safeDown;
  if (total === 0) return 0;
  return Math.round((safeUp / total) * 100);
}


