import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');

test('JavaScript Syntax Validation (app.js)', () => {
  const appJsPath = path.join(rootDir, 'static', 'app.js');
  const code = fs.readFileSync(appJsPath, 'utf8');

  // Verify that code is valid JS without SyntaxError
  assert.doesNotThrow(() => {
    new Function(code);
  }, 'static/app.js contains SyntaxError or invalid JS constructs');
});

test('HTML Element IDs Alignment (index.html vs app.js)', () => {
  const htmlPath = path.join(rootDir, 'static', 'index.html');
  const htmlContent = fs.readFileSync(htmlPath, 'utf8');

  const requiredIds = [
    'dungeonCanvas',
    'floorCount',
    'roomsPerFloor',
    'loopRate',
    'layoutMethod',
    'generateBtn',
    'showMainPath',
    'floorTabs',
    'tooltip',
    'statRooms',
    'statEdges',
    'statPathLen',
    'statFlow',
    'roomDetails',
    'detailsContent'
  ];

  for (const id of requiredIds) {
    assert.match(
      htmlContent,
      new RegExp(`id="${id}"`),
      `Required HTML element ID "${id}" missing in static/index.html`
    );
  }
});

test('Room Types Consistency in Legend and JS', () => {
  const htmlPath = path.join(rootDir, 'static', 'index.html');
  const jsPath = path.join(rootDir, 'static', 'app.js');

  const htmlContent = fs.readFileSync(htmlPath, 'utf8');
  const jsContent = fs.readFileSync(jsPath, 'utf8');

  const roomTypes = [
    'start',
    'boss',
    'mid_boss',
    'gate',
    'shop',
    'rest',
    'guard_post',
    'key',
    'stairs_up',
    'stairs_down',
    'treasure'
  ];

  for (const type of roomTypes) {
    assert.match(
      jsContent,
      new RegExp(`case '${type}':`),
      `app.js is missing handler for room type '${type}'`
    );
  }
});
