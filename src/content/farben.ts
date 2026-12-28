// Farben für Rad, Helm, Rucksack und Jacke. Zwei sind von Anfang an da, die übrigen kommen mit geschafften Zielen.
export const TEILE = ['rucksack', 'helm', 'jacke', 'rad'] as const;
export type Teil = (typeof TEILE)[number];
export type Wahl = Record<Teil, number>;
export const AB = [0, 0, 1, 3, 5, 7];
export const FARBEN: Record<Teil, { name: string; farben: [string, number][] }> = {
  rucksack: { name: 'Rucksack', farben: [['Gelb', 0xffc20e], ['Rot', 0xc8372d], ['Blau', 0x2f6fb0], ['Grün', 0x3f8a55], ['Weiß', 0xe8e6df], ['Orange', 0xe8722a]] },
  helm: { name: 'Helm', farben: [['Weiß', 0xeeebe2], ['Schwarz', 0x23272b], ['Rot', 0xb9332a], ['Blau', 0x2d62a0], ['Gelb', 0xf2b90f], ['Türkis', 0x2a9d8f]] },
  jacke: { name: 'Jacke', farben: [['Dunkelblau', 0x2f4a60], ['Grau', 0x6b7075], ['Grün', 0x3d6048], ['Schwarz', 0x24282c], ['Senf', 0xb98a1e], ['Hellblau', 0x7fa6bf]] },
  rad: { name: 'Rad', farben: [['Weiß', 0xe2e3e2], ['Schwarz', 0x1d2023], ['Rot', 0xb9332a], ['Petrol', 0x1f6f73], ['Gelb', 0xf2b90f], ['Kupfer', 0xb0643a]] },
};
/** Frisuren, alle von Anfang an. Beim ersten Start wählt der Zufall, danach jede und jeder selbst. */
export const HAARE = ['Kurz', 'Zopf', 'Lang'] as const;
export const HAARFARBEN: [string, number][] = [['Schwarz', 0x1d1715], ['Braun', 0x4a2e1e], ['Hellbraun', 0x7a5232], ['Rot', 0x9a4a22], ['Dunkelblond', 0x9a7442], ['Blond', 0xc9a05a]];
export const HAUT: [string, number][] = [['Sehr hell', 0xe3b596], ['Hell', 0xcf9c78], ['Mittel', 0xb88767], ['Hellbraun', 0x94623f], ['Braun', 0x6b4430], ['Dunkelbraun', 0x452b20]];
/** Aus der Wahl (Nummern) werden Farbwerte. */
export const farbwerte = (w: Wahl) => Object.fromEntries(TEILE.map((t) => [t, FARBEN[t].farben[w[t]][1]])) as Record<Teil, number>;
