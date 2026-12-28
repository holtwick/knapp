import { describe, expect, it } from 'vitest';
import { KARTEN, neu, tag, tageBis, worte } from '../src/content/maerz';

describe('Neue Scooter-Regeln', () => {
  it('wechselt genau am 1. März 2027 von „ab“ auf „seit“', () => {
    expect(worte('2027-02-28').wann).toBe('Ab 1. März 2027'); expect(worte('2027-02-28').rest).toContain('28. Februar');
    expect(worte('2027-03-01').wann).toBe('Seit 1. März 2027'); expect(worte('2027-03-01').rest).toBe('');
    expect(neu(tag(new Date(2027, 2, 1, 0, 5)))).toBe(true); expect(neu(tag(new Date(2027, 1, 28, 23, 55)))).toBe(false);
  });
  it('zählt die Tage richtig', () => { expect(tageBis('2026-12-28')).toBe(63); expect(tageBis('2027-02-28')).toBe(1); expect(tageBis('2027-04-01')).toBe(0); });
  it('Raten lohnt sich nicht: gleich oft Ja und Nein, nie dreimal dasselbe', () => {
    expect(KARTEN.filter((k) => k.geht).length).toBe(KARTEN.length / 2);
    for (let i = 2; i < KARTEN.length; i++) expect(new Set(KARTEN.slice(i - 2, i + 1).map((k) => k.geht)).size).toBe(2);
  });
  it('Antwort und Vergleich widersprechen sich nie', () => { for (const k of KARTEN) expect(/^(Verboten|Ab 14)/.test(k.nachher), k.lage).toBe(!k.geht); });
  it('Texte bleiben kurz und ruhig', () => {
    for (const k of KARTEN) for (const s of `${k.lage} ${k.warum}`.split(/(?<=\.)\s/)) { expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(12); expect(s).not.toContain('!'); }
  });
});
