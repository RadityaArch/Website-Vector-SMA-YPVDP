import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCanonicalUrl,
  CANONICAL_ORIGIN,
  resolveAbsoluteAssetUrl,
  resolveRouteSeo,
  resolveSiteOrigin,
} from './seo.ts';

test('resolveSiteOrigin consolidates Vercel production aliases onto vectorypvdp.vercel.app', () => {
  assert.equal(resolveSiteOrigin('https://vectorypvdp.vercel.app'), CANONICAL_ORIGIN);
  assert.equal(
    resolveSiteOrigin('https://website-vector-sma-ypvdp.vercel.app'),
    CANONICAL_ORIGIN
  );
  assert.equal(resolveSiteOrigin('http://localhost:3000'), 'http://localhost:3000');
  assert.equal(resolveSiteOrigin(undefined), CANONICAL_ORIGIN);
});

test('buildCanonicalUrl normalizes trailing slashes cleanly', () => {
  assert.equal(
    buildCanonicalUrl('/', 'https://vectorypvdp.vercel.app'),
    'https://vectorypvdp.vercel.app/'
  );
  assert.equal(
    buildCanonicalUrl('/projects/', 'https://website-vector-sma-ypvdp.vercel.app'),
    'https://vectorypvdp.vercel.app/projects'
  );
  assert.equal(
    buildCanonicalUrl('about', 'https://vectorypvdp.vercel.app'),
    'https://vectorypvdp.vercel.app/about'
  );
});

test('resolveAbsoluteAssetUrl avoids invalid media:// or data: URLs for social OG cards', () => {
  assert.equal(
    resolveAbsoluteAssetUrl('media://uploaded-photo', 'https://vectorypvdp.vercel.app'),
    'https://vectorypvdp.vercel.app/src/assets/images/hero_vector_robotics_workshop_1796231292950.jpg'
  );
  assert.equal(
    resolveAbsoluteAssetUrl('/images/project-oled-keychain.svg', 'https://vectorypvdp.vercel.app'),
    'https://vectorypvdp.vercel.app/images/project-oled-keychain.svg'
  );
});

test('resolveRouteSeo produces SMA YPVDP branded metadata and structured data across routes', () => {
  const home = resolveRouteSeo({ page: 'home' }, undefined, undefined, 'https://vectorypvdp.vercel.app');
  assert.ok(home.title.includes('VECTOR'));
  assert.ok(home.title.includes('SMA YPVDP'));
  assert.ok(home.description.length >= 110 && home.description.length <= 160);
  assert.equal(home.canonicalUrl, 'https://vectorypvdp.vercel.app/');
  assert.equal(home.ogType, 'website');
  assert.ok(Array.isArray((home.structuredData as { '@graph'?: unknown[] })['@graph']));

  const about = resolveRouteSeo({ page: 'about' }, undefined, undefined, 'https://vectorypvdp.vercel.app');
  assert.ok(about.title.includes('SMA YPVDP'));
  assert.equal(about.canonicalUrl, 'https://vectorypvdp.vercel.app/about');

  const detail = resolveRouteSeo(
    { page: 'project-detail', slug: 'pid-line-follower-robot' },
    undefined,
    {
      id: 'p2',
      slug: 'pid-line-follower-robot',
      title: 'Robot Line Follower PID Otonom',
      category: 'Robotics',
      year: '2027',
      status: 'Active',
      shortDescription: 'Robot line follower dengan kendali PID adaptif.',
      thumbnailUrl: '/images/project-line-follower.svg',
      overview: '',
      problemStatement: '',
      objectives: [],
      howItWorks: '',
      components: [],
      developmentProcess: [],
      galleryImages: [],
      videoUrl: '',
      resultsOutcomes: '',
      featuredOnLanding: true,
    },
    'https://vectorypvdp.vercel.app'
  );
  assert.equal(detail.ogType, 'article');
  assert.ok(detail.title.includes('Robot Line Follower PID Otonom'));
  assert.ok(detail.title.includes('SMA YPVDP'));
  assert.equal(
    detail.canonicalUrl,
    'https://vectorypvdp.vercel.app/projects/pid-line-follower-robot'
  );
});
