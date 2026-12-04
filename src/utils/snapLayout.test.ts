import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLUMN_PCT_STEP,
  DEFAULT_ABOUT_CANVAS_BLOCKS,
  DEFAULT_HOME_CANVAS_BLOCKS,
  MIN_BLOCK_HEIGHT_PX,
  MIN_BLOCK_WIDTH_PCT,
  VERTICAL_PX_STEP,
  clampBlockDimensions,
  clampBlockPosition,
  createStarterCanvasBlock,
  getDefaultAboutSectionBlock,
  getDefaultHomeSectionBlock,
  getRequiredCanvasHeightPx,
  snapColumnPct,
  snapMoveWithGuides,
  snapResizeRect,
  snapVerticalPx,
  tidyBlockToGrid,
} from './snapLayout.ts';
import type { CanvasBlock } from '../types.ts';

test('snapColumnPct and snapVerticalPx align cleanly to 24-col horizontal & 16px vertical grid', () => {
  assert.equal(snapColumnPct(0), 0);
  assert.equal(snapColumnPct(50.3), 50);
  assert.equal(snapColumnPct(12.2), Math.round((COLUMN_PCT_STEP * 3) * 100) / 100);
  assert.equal(snapColumnPct(120), 100);
  assert.equal(snapColumnPct(-5), 0);

  assert.equal(snapVerticalPx(0), 0);
  assert.equal(snapVerticalPx(23), 16);
  assert.equal(snapVerticalPx(25), 32);
  assert.equal(snapVerticalPx(100, false), 100);
  assert.equal(VERTICAL_PX_STEP, 16);
});

test('clampBlockDimensions and clampBlockPosition enforce bounds and keep block inside 0..100%', () => {
  const dims = clampBlockDimensions(2, 20, true);
  assert.equal(dims.wPct, Math.round(MIN_BLOCK_WIDTH_PCT * 100) / 100);
  assert.equal(dims.hPx, MIN_BLOCK_HEIGHT_PX);

  const pos = clampBlockPosition({ xPct: 90, yPx: -12, wPct: 25, hPx: 160 }, true);
  assert.equal(pos.xPct, 75);
  assert.equal(pos.yPx, 0);
});

test('snapMoveWithGuides emits magnetic centerline and sibling alignment guides', () => {
  const sibling: CanvasBlock = {
    id: 'sib-1',
    page: 'home',
    type: 'text',
    xPct: 12.5,
    yPx: 160,
    wPct: 25,
    hPx: 128,
    zIndex: 11,
    text: 'Blok Acuan',
    textAlign: 'left',
    fontSize: 'base',
    variant: 'card',
    imageUrl: '',
  };

  // Near 50% centerline (w=25 => center at x=37.5)
  const centerSnap = snapMoveWithGuides(
    { xPct: 36.8, yPx: 400, wPct: 25, hPx: 128 },
    [sibling],
    true
  );
  assert.equal(centerSnap.xPct, 37.5);
  assert.ok(centerSnap.guides.some((g) => g.axis === 'x' && g.posPct === 50));

  // Near sibling left edge and bottom+16px gap
  const sibSnap = snapMoveWithGuides(
    { xPct: 13.1, yPx: 299, wPct: 25, hPx: 128 },
    [sibling],
    true
  );
  assert.equal(sibSnap.xPct, 12.5);
  assert.equal(sibSnap.yPx, 304);
  assert.ok(sibSnap.guides.some((g) => g.axis === 'x' && g.posPct === 12.5));
  assert.ok(sibSnap.guides.some((g) => g.axis === 'y' && g.posPx === 304));
});

test('snapResizeRect respects handle axis, minimum sizes, and 100% right boundary', () => {
  const start = { xPct: 50, yPx: 160, wPct: 25, hPx: 160 };
  const resized = snapResizeRect(start, 60, -200, 'se', true);
  assert.equal(resized.wPct, 50); // capped at 100 - 50
  assert.equal(resized.hPx, MIN_BLOCK_HEIGHT_PX);

  const heightOnly = snapResizeRect(start, 40, 35, 's', true);
  assert.equal(heightOnly.wPct, 25); // unchanged for 's' handle
  assert.equal(heightOnly.hPx, 192); // 160 + 35 -> snaps to 192
});

test('createStarterCanvasBlock staggers placement, builds widgets & CTA buttons, and tidyBlockToGrid snaps cleanly', () => {
  const first = createStarterCanvasBlock({
    id: 'blk-1',
    page: 'home',
    type: 'text',
    existingOnPage: [],
  });
  const second = createStarterCanvasBlock({
    id: 'blk-2',
    page: 'home',
    type: 'image',
    existingOnPage: [first],
  });
  assert.notEqual(first.xPct, second.xPct);
  assert.equal(second.zIndex, first.zIndex + 1);

  const ctaBox = createStarterCanvasBlock({
    id: 'blk-cta',
    page: 'home',
    type: 'text',
    existingOnPage: [first, second],
    withButton: true,
  });
  assert.equal(ctaBox.buttonEnabled, true);
  assert.equal(ctaBox.buttonLayout, 'right');
  assert.equal(ctaBox.imagePosition, 'top');
  assert.equal(ctaBox.wPct, 100);

  const projWidget = createStarterCanvasBlock({
    id: 'blk-proj',
    page: 'about',
    type: 'projects-widget',
    existingOnPage: [],
    filterCategory: 'Robotics',
  });
  assert.equal(projWidget.type, 'projects-widget');
  assert.equal(projWidget.filterCategory, 'Robotics');
  assert.equal(projWidget.maxItems, 3);

  const aboutWidget = createStarterCanvasBlock({
    id: 'blk-about-keychain',
    page: 'about',
    type: 'about-keychain-widget',
    existingOnPage: [projWidget],
  });
  assert.equal(aboutWidget.type, 'about-keychain-widget');
  assert.equal(aboutWidget.wPct, 100);
  assert.equal(aboutWidget.hPx, 512);

  assert.equal(DEFAULT_HOME_CANVAS_BLOCKS.length, 4);
  assert.equal(getDefaultHomeSectionBlock('home-sec-cta').buttonHref, '/about');
  assert.equal(DEFAULT_ABOUT_CANVAS_BLOCKS.length, 5);
  assert.equal(getDefaultAboutSectionBlock('about-sec-roadmap').type, 'about-roadmap-widget');

  const noisy: CanvasBlock = { ...first, xPct: 13.7, yPx: 151, wPct: 34.1, hPx: 153 };
  const tidied = tidyBlockToGrid(noisy);
  assert.equal(Math.round(tidied.yPx % VERTICAL_PX_STEP), 0);
  assert.ok(getRequiredCanvasHeightPx([tidied]) >= tidied.yPx + tidied.hPx);
});
