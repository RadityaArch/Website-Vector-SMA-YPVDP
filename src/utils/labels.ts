import type { CategoryOption, DocumentationCategory, ProjectCategory } from '../types.ts';

export const PROJECT_CATEGORY_LABELS: Record<string, string> = {
  'IoT & ESP32': 'IoT & ESP32',
  Robotics: 'Robotika',
  Electronics: 'Elektronika',
  'Embedded Systems': 'Sistem Tertanam',
};

export const DOC_CATEGORY_LABELS: Record<string, string> = {
  Activity: 'Aktivitas',
  Workshop: 'Workshop',
  Event: 'Acara',
  Development: 'Pengembangan',
};

export const DEFAULT_PROJECT_CATEGORIES: CategoryOption[] = [
  { id: 'IoT & ESP32', label: 'IoT & ESP32' },
  { id: 'Robotics', label: 'Robotika' },
  { id: 'Electronics', label: 'Elektronika' },
  { id: 'Embedded Systems', label: 'Sistem Tertanam' },
];

export const DEFAULT_DOC_CATEGORIES: CategoryOption[] = [
  { id: 'Activity', label: 'Aktivitas' },
  { id: 'Workshop', label: 'Workshop' },
  { id: 'Event', label: 'Acara' },
  { id: 'Development', label: 'Pengembangan' },
];

export function formatProjectCategory(
  category: ProjectCategory,
  customCategories?: CategoryOption[]
): string {
  const customMatch = customCategories?.find((c) => c.id === category);
  if (customMatch?.label) return customMatch.label;
  return PROJECT_CATEGORY_LABELS[category] || category;
}

export function formatDocCategory(
  category: DocumentationCategory,
  customCategories?: CategoryOption[]
): string {
  const customMatch = customCategories?.find((c) => c.id === category);
  if (customMatch?.label) return customMatch.label;
  return DOC_CATEGORY_LABELS[category] || category;
}

export function buildCategoryOptionId(label: string, existing: CategoryOption[]): string {
  const clean = label.trim().slice(0, 64);
  if (!clean) return `cat-${Date.now()}`;
  const lower = clean.toLowerCase();
  const duplicate = existing.some(
    (c) => c.id.toLowerCase() === lower || c.label.toLowerCase() === lower
  );
  if (!duplicate) return clean;
  return `${clean.slice(0, 48)}-${existing.length + 1}`;
}

