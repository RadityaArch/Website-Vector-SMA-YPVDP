import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRetroAccent,
  RETRO_SPECTRUM,
  resolveInitialTheme,
  toggleThemeMode,
} from './theme.ts';

test('resolveInitialTheme honors explicit stored theme over system preference', () => {
  assert.equal(resolveInitialTheme('dark', false), 'dark');
  assert.equal(resolveInitialTheme('light', true), 'light');
});

test('resolveInitialTheme detects system preference when no valid override exists', () => {
  assert.equal(resolveInitialTheme(null, true), 'dark');
  assert.equal(resolveInitialTheme(null, false), 'light');
  assert.equal(resolveInitialTheme('unknown', true), 'dark');
  assert.equal(resolveInitialTheme(undefined, false), 'light');
});

test('toggleThemeMode alternates cleanly between light and dark', () => {
  assert.equal(toggleThemeMode('light'), 'dark');
  assert.equal(toggleThemeMode('dark'), 'light');
});

test('getRetroAccent cycles cleanly across the 4-color retro spectrum', () => {
  assert.equal(getRetroAccent(0).name, RETRO_SPECTRUM[0].name);
  assert.equal(getRetroAccent(RETRO_SPECTRUM.length).name, RETRO_SPECTRUM[0].name);
  assert.equal(RETRO_SPECTRUM.length, 4);
  for (const accent of RETRO_SPECTRUM) {
    assert.ok(accent.barColor.startsWith('#'));
  }
});
