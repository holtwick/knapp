import { afterEach, expect, it, vi } from 'vitest';
import { hole, lege } from '../src/speicher';

afterEach(() => vi.unstubAllGlobals());
it('gesperrter Speicher hält das Spiel nicht auf', () => {
  const zu = () => { throw new Error('SecurityError'); };
  vi.stubGlobal('localStorage', { getItem: zu, setItem: zu }); expect(hole('knapp.stand')).toBeNull(); expect(() => lege('knapp.stand', '{}')).not.toThrow();
});
it('sonst wird gelesen, was geschrieben wurde', () => {
  const m = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) });
  lege('a', '1'); expect(hole('a')).toBe('1'); expect(hole('b')).toBeNull();
});
