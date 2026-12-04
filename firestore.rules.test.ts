import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  FIRESTORE_ID_PATTERN,
  MAX_MEDIA_DATA_URL_LENGTH,
  isValidFirestoreId,
  sanitizeAboutPayload,
  sanitizeDocumentationPayload,
  sanitizeIdeaInput,
  sanitizeLandingPayload,
  sanitizeProjectPayload,
  sanitizeStudioPayload,
  sortIdeasByTopUpvotes,
} from './src/utils/firestoreValidation.ts';
import { computeNextVoteCounts } from './src/utils/firestoreIdeas.ts';
import { DEFAULT_SITE_CONTENT } from './src/utils/content.ts';

const ADMIN_EMAILS = ['niertopian@gmail.com', 'vectorypvdp@gmail.com'];
const ADMIN_EMAIL = ADMIN_EMAILS[0];
const VECTOR_ADMIN_EMAIL = ADMIN_EMAILS[1];

interface AuthContext {
  uid: string;
  email: string;
  email_verified: boolean;
}

// Pure mirror evaluator of firestore.rules invariants + Dirty Dozen checks
function evaluateSimulatedRule(params: {
  auth: AuthContext | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  collection:
    | 'site_config_landing'
    | 'site_config_about'
    | 'projects'
    | 'documentation'
    | 'site_media'
    | 'admins';
  docId: string;
  incoming?: Record<string, unknown>;
  existing?: Record<string, unknown> | null;
  queryWhereVisibilityPublic?: boolean;
  serverTimestampToken?: string;
}): 'ALLOW' | 'PERMISSION_DENIED' {
  const { auth, operation, collection, docId, incoming, existing } = params;

  const isSignedIn = auth !== null;
  const isVerified = isSignedIn && auth.email_verified === true;
  const isBootstrappedAdmin = isVerified && ADMIN_EMAILS.includes(auth.email);

  // Path guard on single-doc ops
  if (operation !== 'list' && !isValidFirestoreId(docId)) {
    return 'PERMISSION_DENIED';
  }

  // List queries must enforce visibility == 'public' or bootstrapped admin
  if (operation === 'list') {
    if (collection === 'site_config_landing' || collection === 'site_config_about' || collection === 'site_media' || collection === 'admins') {
      return 'PERMISSION_DENIED';
    }
    if (params.queryWhereVisibilityPublic || isBootstrappedAdmin) {
      return 'ALLOW';
    }
    return 'PERMISSION_DENIED';
  }

  // Get access
  if (operation === 'get') {
    if (collection === 'admins') {
      if (isSignedIn && (auth.uid === docId || isBootstrappedAdmin)) {
        return 'ALLOW';
      }
      return 'PERMISSION_DENIED';
    }
    if (!existing || existing.visibility === 'public' || isBootstrappedAdmin) {
      return 'ALLOW';
    }
    return 'PERMISSION_DENIED';
  }

  // Write operations (create, update, delete)
  if (!isBootstrappedAdmin) {
    return 'PERMISSION_DENIED';
  }

  if (operation === 'delete') {
    return 'ALLOW';
  }

  if (!incoming || !auth) {
    return 'PERMISSION_DENIED';
  }

  // Temporal integrity: createdAt & updatedAt must match server request.time sentinel
  const expectedTime = params.serverTimestampToken ?? 'SERVER_TIME';
  if (incoming.updatedAt !== expectedTime) {
    return 'PERMISSION_DENIED';
  }

  if (operation === 'create') {
    if (incoming.ownerUid !== auth.uid) return 'PERMISSION_DENIED';
    if (incoming.createdAt !== expectedTime) return 'PERMISSION_DENIED';
  }

  if (operation === 'update') {
    if (!existing) return 'PERMISSION_DENIED';
    if (incoming.ownerUid !== existing.ownerUid) return 'PERMISSION_DENIED';
    if (incoming.createdAt !== existing.createdAt) return 'PERMISSION_DENIED';
  }

  if (collection === 'site_media') {
    const allowedKeys = [
      'visibility',
      'id',
      'fileName',
      'mimeType',
      'dataUrl',
      'ownerUid',
      'createdAt',
      'updatedAt',
    ];
    const keys = Object.keys(incoming);
    if (!allowedKeys.every((k) => keys.includes(k)) || !keys.every((k) => allowedKeys.includes(k))) {
      return 'PERMISSION_DENIED';
    }
    if (
      incoming.visibility !== 'public' ||
      incoming.id !== docId ||
      typeof incoming.dataUrl !== 'string' ||
      incoming.dataUrl.length < 10 ||
      incoming.dataUrl.length > MAX_MEDIA_DATA_URL_LENGTH ||
      !incoming.dataUrl.startsWith('data:image/') ||
      !ALLOWED_MEDIA_MIME_TYPES.includes(incoming.mimeType as (typeof ALLOWED_MEDIA_MIME_TYPES)[number])
    ) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  if (collection === 'projects') {
    const allowedKeys = [
      'visibility',
      'id',
      'slug',
      'title',
      'category',
      'year',
      'status',
      'shortDescription',
      'thumbnailUrl',
      'overview',
      'problemStatement',
      'objectives',
      'howItWorks',
      'components',
      'developmentProcess',
      'galleryImages',
      'videoUrl',
      'resultsOutcomes',
      'featuredOnLanding',
      'sortOrder',
      'ownerUid',
      'createdAt',
      'updatedAt',
    ];
    const keys = Object.keys(incoming);
    if (!allowedKeys.every((k) => keys.includes(k)) || !keys.every((k) => allowedKeys.includes(k))) {
      return 'PERMISSION_DENIED';
    }
    if (!Array.isArray(incoming.objectives) || incoming.objectives.length > 20) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  return 'ALLOW';
}

test('firestore.rules file exists, starts with rules_version = 2, and has default deny', () => {
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('allow read, write: if false;'));
  assert.ok(rulesText.includes('isValidLandingConfig'));
  assert.ok(rulesText.includes('isValidAboutConfig'));
  assert.ok(rulesText.includes('isValidStudioConfig'));
  assert.ok(rulesText.includes('isValidProject'));
  assert.ok(rulesText.includes('isValidDocumentation'));
  assert.ok(rulesText.includes('isValidSiteMedia'));
  assert.ok(rulesText.includes('isValidAdminUser'));
});

test('Dirty Dozen #1–#3: rejects unauthenticated writes, non-admin writes, and unverified email spoofing', () => {
  const validMedia = {
    visibility: 'public',
    id: 'img-1',
    fileName: 'photo.png',
    mimeType: 'image/png',
    dataUrl: 'data:image/png;base64,AAAA1234567890',
    ownerUid: 'admin-uid',
    createdAt: 'SERVER_TIME',
    updatedAt: 'SERVER_TIME',
  };

  assert.equal(
    evaluateSimulatedRule({
      auth: null,
      operation: 'create',
      collection: 'site_media',
      docId: 'img-1',
      incoming: validMedia,
    }),
    'PERMISSION_DENIED'
  );

  assert.equal(
    evaluateSimulatedRule({
      auth: { uid: 'student-1', email: 'student@school.id', email_verified: true },
      operation: 'create',
      collection: 'site_media',
      docId: 'img-1',
      incoming: { ...validMedia, ownerUid: 'student-1' },
    }),
    'PERMISSION_DENIED'
  );

  // Email spoofing with email_verified: false (for both admin emails)
  assert.equal(
    evaluateSimulatedRule({
      auth: { uid: 'spoof-uid', email: ADMIN_EMAIL, email_verified: false },
      operation: 'create',
      collection: 'site_media',
      docId: 'img-1',
      incoming: { ...validMedia, ownerUid: 'spoof-uid' },
    }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateSimulatedRule({
      auth: { uid: 'spoof-uid-2', email: VECTOR_ADMIN_EMAIL, email_verified: false },
      operation: 'create',
      collection: 'site_media',
      docId: 'img-1',
      incoming: { ...validMedia, ownerUid: 'spoof-uid-2' },
    }),
    'PERMISSION_DENIED'
  );

  // Verified vectorypvdp@gmail.com admin write succeeds
  assert.equal(
    evaluateSimulatedRule({
      auth: { uid: 'vector-admin-uid', email: VECTOR_ADMIN_EMAIL, email_verified: true },
      operation: 'create',
      collection: 'site_media',
      docId: 'img-1',
      incoming: { ...validMedia, ownerUid: 'vector-admin-uid' },
    }),
    'ALLOW'
  );
});

test('Dirty Dozen #4–#8: rejects shadow fields, ownerUid spoofing, client timestamp forgery, and ID poisoning', () => {
  const adminAuth: AuthContext = { uid: 'admin-uid', email: ADMIN_EMAIL, email_verified: true };
  const baseProj = {
    ...sanitizeProjectPayload(DEFAULT_SITE_CONTENT.projects[0], 0),
    visibility: 'public',
    ownerUid: 'admin-uid',
    createdAt: 'SERVER_TIME',
    updatedAt: 'SERVER_TIME',
  };

  // Shadow field injection
  assert.equal(
    evaluateSimulatedRule({
      auth: adminAuth,
      operation: 'create',
      collection: 'projects',
      docId: baseProj.id,
      incoming: { ...baseProj, isVerified: true },
    }),
    'PERMISSION_DENIED'
  );

  // ownerUid spoofing
  assert.equal(
    evaluateSimulatedRule({
      auth: adminAuth,
      operation: 'create',
      collection: 'projects',
      docId: baseProj.id,
      incoming: { ...baseProj, ownerUid: 'other-uid' },
    }),
    'PERMISSION_DENIED'
  );

  // Client timestamp forgery
  assert.equal(
    evaluateSimulatedRule({
      auth: adminAuth,
      operation: 'create',
      collection: 'projects',
      docId: baseProj.id,
      incoming: { ...baseProj, createdAt: '2020-01-01T00:00:00Z' },
    }),
    'PERMISSION_DENIED'
  );

  // ID poisoning (1500 chars & path traversal)
  assert.equal(isValidFirestoreId('a'.repeat(1500)), false);
  assert.equal(isValidFirestoreId('../admins'), false);
  assert.equal(FIRESTORE_ID_PATTERN.test(baseProj.id), true);
});

test('Dirty Dozen #9–#12: rejects oversized media, bad MIME, unconstrained list scraping, and non-admin privilege escalation', () => {
  const adminAuth: AuthContext = { uid: 'admin-uid', email: ADMIN_EMAIL, email_verified: true };

  // Oversized dataUrl > 750KB
  assert.equal(
    evaluateSimulatedRule({
      auth: adminAuth,
      operation: 'create',
      collection: 'site_media',
      docId: 'media-huge',
      incoming: {
        visibility: 'public',
        id: 'media-huge',
        fileName: 'huge.png',
        mimeType: 'image/png',
        dataUrl: `data:image/png;base64,${'A'.repeat(760000)}`,
        ownerUid: 'admin-uid',
        createdAt: 'SERVER_TIME',
        updatedAt: 'SERVER_TIME',
      },
    }),
    'PERMISSION_DENIED'
  );

  // Non-image HTML MIME smuggling
  assert.equal(
    evaluateSimulatedRule({
      auth: adminAuth,
      operation: 'create',
      collection: 'site_media',
      docId: 'media-xss',
      incoming: {
        visibility: 'public',
        id: 'media-xss',
        fileName: 'xss.html',
        mimeType: 'text/html',
        dataUrl: 'data:text/html,<script>alert(1)</script>',
        ownerUid: 'admin-uid',
        createdAt: 'SERVER_TIME',
        updatedAt: 'SERVER_TIME',
      },
    }),
    'PERMISSION_DENIED'
  );

  // Unconstrained list query without visibility == 'public'
  assert.equal(
    evaluateSimulatedRule({
      auth: null,
      operation: 'list',
      collection: 'projects',
      docId: '',
      queryWhereVisibilityPublic: false,
    }),
    'PERMISSION_DENIED'
  );

  // Constrained public list query succeeds
  assert.equal(
    evaluateSimulatedRule({
      auth: null,
      operation: 'list',
      collection: 'projects',
      docId: '',
      queryWhereVisibilityPublic: true,
    }),
    'ALLOW'
  );

  // Non-admin reading/creating another user's admin doc fails
  assert.equal(
    evaluateSimulatedRule({
      auth: { uid: 'attacker', email: 'a@b.com', email_verified: true },
      operation: 'create',
      collection: 'admins',
      docId: 'attacker',
      incoming: { uid: 'attacker', email: 'a@b.com', role: 'admin', createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' },
    }),
    'PERMISSION_DENIED'
  );
});

test('Sanitizers clamp oversized fields and enforce schema invariants cleanly', () => {
  const dirtyLanding = {
    ...DEFAULT_SITE_CONTENT.landing,
    heroKicker: 'X'.repeat(500),
    disciplines: Array.from({ length: 20 }, (_, i) => ({
      index: String(i),
      title: 'T',
      description: 'D',
    })),
  };
  const safeLanding = sanitizeLandingPayload(dirtyLanding);
  assert.equal(safeLanding.heroKicker.length, 200);
  assert.equal(safeLanding.disciplines.length, 12);

  const dirtyAbout = {
    ...DEFAULT_SITE_CONTENT.about,
    keychainProjectSlug: 'invalid slug with spaces!!',
    keychainImageUrl: '  https://example.com/keychain.png  ',
    keychainMediaMode: 'both' as const,
    possibilities: [
      {
        ...DEFAULT_SITE_CONTENT.about.possibilities[0],
        imageUrl: '  /uploads/poss-1.png  ',
      },
    ],
    roadmapStages: [
      {
        ...DEFAULT_SITE_CONTENT.about.roadmapStages[0],
        imageUrl: '  /uploads/stage-1.png  ',
      },
    ],
    oledScreens: [],
  };
  const safeAbout = sanitizeAboutPayload(dirtyAbout);
  assert.equal(safeAbout.oledScreens.length, 1);
  assert.ok(isValidFirestoreId(safeAbout.keychainProjectSlug));
  assert.equal(safeAbout.keychainImageUrl, 'https://example.com/keychain.png');
  assert.equal(safeAbout.keychainMediaMode, 'both');
  assert.equal(safeAbout.possibilities[0].imageUrl, '/uploads/poss-1.png');
  assert.equal(safeAbout.roadmapStages[0].imageUrl, '/uploads/stage-1.png');

  const safeProjCustom = sanitizeProjectPayload(
    { ...DEFAULT_SITE_CONTENT.projects[0], category: 'AI & Computer Vision' },
    0
  );
  assert.equal(safeProjCustom.category, 'AI & Computer Vision');

  const safeDoc = sanitizeDocumentationPayload(
    { ...DEFAULT_SITE_CONTENT.documentation[0], category: 'Lomba Nasional' },
    1
  );
  assert.equal(safeDoc.sortOrder, 1);
  assert.equal(safeDoc.category, 'Lomba Nasional');

  const safeStudio = sanitizeStudioPayload({
    pageTexts: { 'nav.brand': 'VECTOR TEST', 'bad key!': 'ignored' },
    canvasBlocks: [
      {
        id: 'blk-1',
        page: 'home',
        type: 'text',
        xPct: 99,
        yPx: -20,
        wPct: 50,
        hPx: 40,
        zIndex: 999,
        kicker: '  Kicker  ',
        text: 'Judul Blok',
        subtitle: '',
        textAlign: 'center',
        fontSize: 'xl',
        variant: 'card',
        imageUrl: 'https://example.com/card.jpg',
        imagePosition: 'left',
        buttonEnabled: true,
        buttonText: 'Buka Proker',
        buttonHref: '/about#programs',
        buttonVariant: 'coral',
        buttonLayout: 'right',
      },
      {
        id: 'blk-widget',
        page: 'about',
        type: 'about-intro-widget',
        xPct: 0,
        yPx: 16,
        wPct: 100,
        hPx: 416,
        zIndex: 12,
        text: 'Tentang',
        textAlign: 'left',
        fontSize: 'xl',
        variant: 'minimal',
        imageUrl: '',
        maxItems: 20,
      },
    ],
    projectCategories: [{ id: 'Robotics', label: 'Robotika Otonom' }],
    documentationCategories: [],
    projectOrder: ['proj-2', 'proj-1', 'proj-2'],
    documentationOrder: ['doc-1'],
    homeCanvasSeeded: true,
    aboutCanvasSeeded: true,
  });
  assert.equal(safeStudio.pageTexts['nav.brand'], 'VECTOR TEST');
  assert.equal(safeStudio.pageTexts['bad key!'], undefined);
  assert.equal(safeStudio.canvasBlocks[0].xPct, 50);
  assert.equal(safeStudio.canvasBlocks[0].yPx, 0);
  assert.equal(safeStudio.canvasBlocks[0].hPx, 80);
  assert.equal(safeStudio.canvasBlocks[0].zIndex, 50);
  assert.equal(safeStudio.canvasBlocks[0].imageUrl, 'https://example.com/card.jpg');
  assert.equal(safeStudio.canvasBlocks[0].imagePosition, 'left');
  assert.equal(safeStudio.canvasBlocks[0].buttonEnabled, true);
  assert.equal(safeStudio.canvasBlocks[0].buttonHref, '/about#programs');
  assert.equal(safeStudio.canvasBlocks[0].buttonVariant, 'coral');
  assert.equal(safeStudio.canvasBlocks[1].type, 'about-intro-widget');
  assert.equal(safeStudio.canvasBlocks[1].maxItems, 12);
  assert.equal(safeStudio.aboutCanvasSeeded, true);
  assert.deepEqual(safeStudio.projectCategories, [
    { id: 'Robotics', label: 'Robotika Otonom' },
  ]);
  assert.deepEqual(safeStudio.documentationCategories, []);
  assert.deepEqual(safeStudio.projectOrder, ['proj-2', 'proj-1']);
});

test('Board of Ideas sanitizes inputs, sorts highest upvotes first, and computes bounded vote transitions', () => {
  assert.throws(() => sanitizeIdeaInput('   ', 'Ide sensor'));
  assert.throws(() => sanitizeIdeaInput('Budi', 'ab'));

  const clean = sanitizeIdeaInput('  Radithya  ', '  Membuat stasiun cuaca mini ESP32  ');
  assert.equal(clean.authorName, 'Radithya');
  assert.equal(clean.description, 'Membuat stasiun cuaca mini ESP32');

  const sorted = sortIdeasByTopUpvotes([
    { id: '1', upvotes: 2, netScore: 2, createdAtMs: 1000 },
    { id: '2', upvotes: 10, netScore: 8, createdAtMs: 500 },
    { id: '3', upvotes: 10, netScore: 10, createdAtMs: 200 },
  ]);
  assert.deepEqual(sorted.map((x) => x.id), ['3', '2', '1']);

  const firstUp = computeNextVoteCounts({
    upvotes: 4,
    downvotes: 1,
    currentVote: null,
    targetVote: 'up',
  });
  assert.deepEqual(firstUp, { nextVote: 'up', upvotes: 5, downvotes: 1, netScore: 4 });

  const switchToDown = computeNextVoteCounts({
    upvotes: 5,
    downvotes: 1,
    currentVote: 'up',
    targetVote: 'down',
  });
  assert.deepEqual(switchToDown, { nextVote: 'down', upvotes: 4, downvotes: 2, netScore: 2 });

  const toggleOffDown = computeNextVoteCounts({
    upvotes: 4,
    downvotes: 2,
    currentVote: 'down',
    targetVote: 'down',
  });
  assert.deepEqual(toggleOffDown, { nextVote: null, upvotes: 4, downvotes: 1, netScore: 3 });
});

