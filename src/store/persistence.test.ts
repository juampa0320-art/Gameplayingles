import { describe, expect, it } from 'vitest';
import { createInitialState } from './initialState';
import { decodeSaveCode, encodeSaveCode, pickNewest } from './persistence';
import { sanitize } from './storage';

describe('durable saving', () => {
  it('loads whichever copy was saved last', () => {
    const a = { raw: { v: 'local' }, savedAt: 100 };
    const b = { raw: { v: 'backup' }, savedAt: 200 };
    expect(pickNewest(a, b)).toBe('backup');
    expect(pickNewest({ ...a, savedAt: 300 }, b)).toBe('local');
    expect(pickNewest(a, { ...b, savedAt: 100 })).toBe('local'); // tie: the instant local copy
    expect(pickNewest(null, b)).toBe('backup');
    expect(pickNewest(a, null)).toBe('local');
    expect(pickNewest(null, null)).toBeNull();
  });

  it('round-trips a save through a backup code, accents and emoji included', () => {
    const s = createInitialState();
    const state = { ...s, player: { ...s.player, name: 'José 🌎', coins: 999, day: 12 } };
    const code = encodeSaveCode(state);
    expect(code.startsWith('FLSAVE1:')).toBe(true);
    const restored = sanitize(decodeSaveCode(code));
    expect(restored.player).toMatchObject({ name: 'José 🌎', coins: 999, day: 12 });
    // Line breaks added by messaging apps are ignored.
    expect(sanitize(decodeSaveCode(code.replace(/(.{40})/g, '$1\n'))).player.name).toBe('José 🌎');
  });

  it('accepts exported JSON and rejects garbage', () => {
    const s = createInitialState();
    const json = JSON.stringify({ ...s, player: { ...s.player, name: 'Ana' } });
    expect(sanitize(decodeSaveCode(json)).player.name).toBe('Ana');
    expect(decodeSaveCode('FLSAVE1:not base64 !!')).toBeNull();
    expect(decodeSaveCode('hello')).toBeNull();
  });
});
