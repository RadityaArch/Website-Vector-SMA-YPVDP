import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveBootStatusLabel,
  shouldPreferApiFallbackOnUnseededFirestore,
  shouldRenderSiteContent,
  shouldShowBootLoader,
} from './bootSync.ts';

test('shouldShowBootLoader keeps loader active until initial sync finishes', () => {
  assert.equal(
    shouldShowBootLoader({
      initialContentSynced: false,
      loading: false,
      loadError: '',
    }),
    true
  );

  assert.equal(
    shouldShowBootLoader({
      initialContentSynced: true,
      loading: false,
      loadError: '',
    }),
    false
  );
});

test('shouldShowBootLoader activates during manual reload even after initial sync', () => {
  assert.equal(
    shouldShowBootLoader({
      initialContentSynced: true,
      loading: true,
      loadError: '',
    }),
    true
  );

  assert.equal(
    shouldShowBootLoader({
      initialContentSynced: false,
      loading: false,
      loadError: 'Network error',
    }),
    false
  );
});

test('shouldRenderSiteContent prevents rendering default content before sync completes', () => {
  assert.equal(
    shouldRenderSiteContent({
      initialContentSynced: false,
      loading: false,
      loadError: '',
      hasContent: true,
    }),
    false
  );

  assert.equal(
    shouldRenderSiteContent({
      initialContentSynced: true,
      loading: false,
      loadError: '',
      hasContent: true,
    }),
    true
  );

  assert.equal(
    shouldRenderSiteContent({
      initialContentSynced: true,
      loading: true,
      loadError: '',
      hasContent: true,
    }),
    false
  );

  assert.equal(
    shouldRenderSiteContent({
      initialContentSynced: true,
      loading: false,
      loadError: 'Failed',
      hasContent: true,
    }),
    false
  );
});

test('shouldPreferApiFallbackOnUnseededFirestore flags unseeded cloud payloads', () => {
  assert.equal(shouldPreferApiFallbackOnUnseededFirestore(false), true);
  assert.equal(shouldPreferApiFallbackOnUnseededFirestore(true), false);
});

test('resolveBootStatusLabel returns natural Indonesian status copy', () => {
  assert.equal(
    resolveBootStatusLabel({ loading: false }),
    'Menyiapkan tampilan terbaru...'
  );
  assert.equal(
    resolveBootStatusLabel({ loading: true }),
    'Memuat ulang konten terbaru...'
  );
});
