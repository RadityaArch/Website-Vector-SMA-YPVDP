import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_CONTENT, normalizeSiteContent } from './content.ts';

test('normalizeSiteContent fills missing landing and about fields without losing user edits', () => {
  const partial = {
    landing: {
      heroHeadline: 'Judul Baru Kustom',
      heroSubheadline: 'Subjudul kustom.',
      heroImageUrl: '/uploads/custom.png',
      previewPhotos: [],
    },
    about: {
      chairpersonName: 'Pengurus Baru',
      oledScreens: [{ label: 'Layar 1' } as unknown as { label: string; pattern: 'smiley' }],
    },
  } as unknown as Parameters<typeof normalizeSiteContent>[0];

  const normalized = normalizeSiteContent(partial);
  assert.equal(normalized.landing.heroHeadline, 'Judul Baru Kustom');
  assert.equal(normalized.landing.disciplines.length, 4);
  assert.equal(
    normalized.landing.introSectionTitle,
    DEFAULT_SITE_CONTENT.landing.introSectionTitle
  );
  assert.equal(normalized.about.chairpersonName, 'Pengurus Baru');
  assert.equal(normalized.about.oledScreens[0].pattern, 'smiley');
  assert.equal(normalized.projects.length, DEFAULT_SITE_CONTENT.projects.length);
  // Legacy config without homeCanvasSeeded or aboutCanvasSeeded seeds both built-in sets once
  assert.ok(normalized.studio?.canvasBlocks.some((b) => b.id === 'home-sec-projects'));
  assert.ok(normalized.studio?.canvasBlocks.some((b) => b.id === 'about-sec-roadmap'));
  assert.equal(normalized.about.keychainMediaMode, 'oled');
  assert.equal(normalized.studio?.projectCategories?.length, 4);
});

test('normalizeSiteContent respects homeCanvasSeeded=true & aboutCanvasSeeded=true deletions and preserves custom fields', () => {
  const custom = {
    about: {
      ...DEFAULT_SITE_CONTENT.about,
      keychainImageUrl: '/uploads/keychain.png',
      keychainMediaMode: 'both',
      possibilities: [
        {
          ...DEFAULT_SITE_CONTENT.about.possibilities[0],
          imageUrl: '/uploads/poss-1.png',
        },
      ],
      roadmapStages: [
        {
          ...DEFAULT_SITE_CONTENT.about.roadmapStages[0],
          imageUrl: '/uploads/stage-1.png',
        },
      ],
    },
    studio: {
      homeCanvasSeeded: true,
      aboutCanvasSeeded: true,
      canvasBlocks: [],
      projectCategories: [{ id: 'IoT & ESP32', label: 'IoT & ESP32' }],
      documentationCategories: [{ id: 'Workshop', label: 'Pelatihan' }],
      projectOrder: ['proj-food-freshness', 'proj-line-follower'],
      documentationOrder: ['doc-2', 'doc-1'],
    },
  } as unknown as Parameters<typeof normalizeSiteContent>[0];

  const normalized = normalizeSiteContent(custom);
  assert.equal(normalized.studio?.canvasBlocks.length, 0);
  assert.equal(normalized.about.keychainImageUrl, '/uploads/keychain.png');
  assert.equal(normalized.about.keychainMediaMode, 'both');
  assert.equal(normalized.about.possibilities[0].imageUrl, '/uploads/poss-1.png');
  assert.equal(normalized.about.roadmapStages[0].imageUrl, '/uploads/stage-1.png');
  assert.deepEqual(normalized.studio?.projectCategories, [
    { id: 'IoT & ESP32', label: 'IoT & ESP32' },
  ]);
  assert.deepEqual(normalized.studio?.documentationCategories, [
    { id: 'Workshop', label: 'Pelatihan' },
  ]);
  assert.deepEqual(normalized.studio?.projectOrder, [
    'proj-food-freshness',
    'proj-line-follower',
  ]);
});

test('normalizeSiteContent migrates removed legacy hero workshop image to vector schematic fallback', () => {
  const normalized = normalizeSiteContent({
    landing: {
      ...DEFAULT_SITE_CONTENT.landing,
      heroImageUrl: '/src/assets/images/hero_vector_robotics_workshop_1796231292950.jpg',
    },
  });
  assert.equal(normalized.landing.heroImageUrl, '/images/hero-vector-lab.svg');
});
