import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARTISTS } from './data.ts';
import { validateArtists } from './validateArtists.ts';
import type { Artists } from './types.ts';

test('the real ARTISTS dataset validates clean', () => {
  assert.deepEqual(validateArtists(ARTISTS), []);
});

test('reports a song th entry referencing a missing thread key', () => {
  const fixture: Artists = {
    test: {
      name: 'Test Artist',
      threads: { real: { n: 'Real Thread', c: '#fff', g: 'REAL' } },
      songs: [{ id: 'song1', t: 'Song One', y: 2000, a: 'Album', th: ['missing'], d: '' }],
      links: [],
    },
  };
  assert.deepEqual(validateArtists(fixture), [
    'test: song "song1" references missing thread "missing"',
  ]);
});

test('reports a link s/t entry referencing a missing song id', () => {
  const fixture: Artists = {
    test: {
      name: 'Test Artist',
      threads: { real: { n: 'Real Thread', c: '#fff', g: 'REAL' } },
      songs: [{ id: 'song1', t: 'Song One', y: 2000, a: 'Album', th: ['real'], d: '' }],
      links: [{ s: 'song1', t: 'missing-song', th: 'real', note: '' }],
    },
  };
  assert.deepEqual(validateArtists(fixture), [
    'test: link song1->missing-song references missing song "missing-song"',
  ]);
});

test('reports a link th entry referencing a missing thread key', () => {
  const fixture: Artists = {
    test: {
      name: 'Test Artist',
      threads: { real: { n: 'Real Thread', c: '#fff', g: 'REAL' } },
      songs: [
        { id: 'song1', t: 'Song One', y: 2000, a: 'Album', th: ['real'], d: '' },
        { id: 'song2', t: 'Song Two', y: 2001, a: 'Album', th: ['real'], d: '' },
      ],
      links: [{ s: 'song1', t: 'song2', th: 'missing', note: '' }],
    },
  };
  assert.deepEqual(validateArtists(fixture), [
    'test: link song1->song2 references missing thread "missing"',
  ]);
});
